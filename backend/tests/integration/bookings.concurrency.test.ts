import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';
import {
  createAdminAndGetToken,
  createUserAndGetToken,
  resetDatabase,
  seedEventInDb,
} from '../helpers/auth.helper';

describe('Booking concurrency, atomicity, and price snapshot', () => {
  const fixedNow = new Date('2026-06-01T12:00:00.000Z');
  const testApp = createApp({ clock: { now: () => fixedNow } });

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('should prevent overselling when two parallel bookings race for the last seats', async () => {
    const tokenOne = await createUserAndGetToken('user1@example.com');
    const tokenTwo = await createUserAndGetToken('user2@example.com');
    const event = await seedEventInDb({
      eventCode: 'RACE-1',
      dateTime: new Date('2026-07-01T18:00:00.000Z'),
      seatsAvailable: 3,
      ticketPrice: 40,
    });

    const [resOne, resTwo] = await Promise.all([
      request(testApp)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${tokenOne}`)
        .send({ tickets: 2 }),
      request(testApp)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${tokenTwo}`)
        .send({ tickets: 2 }),
    ]);

    const statuses = [resOne.status, resTwo.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);

    const updatedEvent = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
    expect(updatedEvent.seatsAvailable).toBe(1);

    const bookings = await prisma.booking.findMany({ where: { eventId: event.id } });
    expect(bookings).toHaveLength(1);
    expect(bookings[0].tickets).toBe(2);
  });

  it('should handle three parallel single-seat bookings when only two seats remain', async () => {
    const tokenOne = await createUserAndGetToken('u1@example.com');
    const tokenTwo = await createUserAndGetToken('u2@example.com');
    const tokenThree = await createUserAndGetToken('u3@example.com');
    const event = await seedEventInDb({
      eventCode: 'RACE-2',
      dateTime: new Date('2026-07-01T18:00:00.000Z'),
      seatsAvailable: 2,
      ticketPrice: 25,
    });

    const responses = await Promise.all([
      request(testApp)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${tokenOne}`)
        .send({ tickets: 1 }),
      request(testApp)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${tokenTwo}`)
        .send({ tickets: 1 }),
      request(testApp)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${tokenThree}`)
        .send({ tickets: 1 }),
    ]);

    const statuses = responses.map((r) => r.status).sort((a, b) => a - b);
    expect(statuses).toEqual([201, 201, 409]);

    const updatedEvent = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
    expect(updatedEvent.seatsAvailable).toBe(0);

    const bookings = await prisma.booking.findMany({ where: { eventId: event.id } });
    expect(bookings).toHaveLength(2);
  });

  it('should preserve existing booking totalPrice even after event ticketPrice is updated', async () => {
    const userToken = await createUserAndGetToken('buyer@example.com');
    const adminToken = await createAdminAndGetToken('admin@example.com');
    const event = await seedEventInDb({
      eventCode: 'PRICE-LOCK',
      dateTime: new Date('2026-07-01T18:00:00.000Z'),
      ticketPrice: 50,
      seatsAvailable: 10,
    });

    const firstBooking = await request(testApp)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 });

    expect(firstBooking.status).toBe(201);
    expect(firstBooking.body.totalPrice).toBe(100);

    const priceUpdate = await request(testApp)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ticketPrice: 120 });
    expect(priceUpdate.status).toBe(200);

    const existingBooking = await prisma.booking.findUniqueOrThrow({
      where: { id: firstBooking.body.id },
    });
    expect(existingBooking.totalPrice).toBe(100);

    const secondBooking = await request(testApp)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });
    expect(secondBooking.status).toBe(201);
    expect(secondBooking.body.totalPrice).toBe(120);
  });

  it('should roll back seat decrement atomically and return 401 if booking creation fails for missing user', async () => {
    const userToken = await createUserAndGetToken('ghost@example.com');
    const event = await seedEventInDb({
      eventCode: 'ROLLBACK-1',
      dateTime: new Date('2026-07-01T18:00:00.000Z'),
      seatsAvailable: 10,
      ticketPrice: 30,
    });

    // Remove the user after token issuance so booking.create violates FK inside the transaction
    await prisma.user.delete({ where: { email: 'ghost@example.com' } });

    const response = await request(testApp)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 3 });

    expect(response.status).toBe(401);

    const updatedEvent = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
    expect(updatedEvent.seatsAvailable).toBe(10);
  });
});
