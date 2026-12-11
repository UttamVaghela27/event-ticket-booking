import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';
import {
  createAdminAndGetToken,
  createUserAndGetToken,
  resetDatabase,
  seedEventInDb,
} from '../helpers/auth.helper';

describe('POST /api/events/:id/book', () => {
  const fixedNow = new Date('2026-06-01T12:00:00.000Z');
  const testApp = createApp({ clock: { now: () => fixedNow } });

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('should return 401 when no token is provided', async () => {
    const response = await request(testApp).post('/api/events/1/book').send({ tickets: 2 });
    expect(response.status).toBe(401);
  });

  it('should return 403 when an ADMIN attempts to book tickets', async () => {
    const adminToken = await createAdminAndGetToken('admin-book@example.com');
    const event = await seedEventInDb({
      eventCode: 'ADMIN-BLOCK',
      dateTime: new Date('2026-07-01T18:00:00.000Z'),
      seatsAvailable: 20,
    });

    const response = await request(testApp)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ tickets: 1 });

    expect(response.status).toBe(403);
    expect(response.body.message).toMatch(/admin/i);

    const inDb = await prisma.event.findUnique({ where: { id: event.id } });
    expect(inDb?.seatsAvailable).toBe(20);
  });

  it('should return 400 for invalid tickets (0, negative, decimal, string, missing) without changing seatsAvailable', async () => {
    const userToken = await createUserAndGetToken();
    const event = await seedEventInDb({
      eventCode: 'BOOK-VAL',
      dateTime: new Date('2026-07-01T18:00:00.000Z'),
      seatsAvailable: 50,
    });

    for (const invalidBody of [
      { tickets: 0 },
      { tickets: -2 },
      { tickets: 1.5 },
      { tickets: '2' },
      {},
    ]) {
      const res = await request(testApp)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send(invalidBody);

      expect(res.status).toBe(400);
      expect(res.body.message).toBeTruthy();
    }

    const inDb = await prisma.event.findUnique({ where: { id: event.id } });
    expect(inDb?.seatsAvailable).toBe(50);
  });

  it('should return 404 when event does not exist', async () => {
    const userToken = await createUserAndGetToken();

    const response = await request(testApp)
      .post('/api/events/99999/book')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 });

    expect(response.status).toBe(404);
  });

  it('should return 400 when event dateTime has already passed without changing seatsAvailable', async () => {
    const userToken = await createUserAndGetToken();
    const pastEvent = await seedEventInDb({
      eventCode: 'PAST-BOOK',
      dateTime: new Date('2026-05-01T18:00:00.000Z'),
      seatsAvailable: 20,
    });

    const response = await request(testApp)
      .post(`/api/events/${pastEvent.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 });

    expect(response.status).toBe(400);
    expect(response.body.message).toMatch(/past|started/i);

    const inDb = await prisma.event.findUnique({ where: { id: pastEvent.id } });
    expect(inDb?.seatsAvailable).toBe(20);
  });

  it('should reject booking exceeding seatsAvailable without changing seatsAvailable', async () => {
    const userToken = await createUserAndGetToken();
    const event = await seedEventInDb({
      eventCode: 'LOW-SEATS',
      dateTime: new Date('2026-07-01T18:00:00.000Z'),
      seatsAvailable: 3,
    });

    const response = await request(testApp)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 4 });

    expect([400, 409]).toContain(response.status);
    expect(response.body.message).toMatch(/seats/i);

    const inDb = await prisma.event.findUnique({ where: { id: event.id } });
    expect(inDb?.seatsAvailable).toBe(3);
  });

  it('should return 201, store CONFIRMED booking with snapshot totalPrice and bookedAt, and decrement seatsAvailable', async () => {
    const userToken = await createUserAndGetToken('buyer@example.com');
    const buyer = await prisma.user.findUniqueOrThrow({ where: { email: 'buyer@example.com' } });
    const event = await seedEventInDb({
      eventCode: 'BOOK-OK',
      dateTime: new Date('2026-07-01T18:00:00.000Z'),
      ticketPrice: 49.99,
      seatsAvailable: 10,
    });

    const response = await request(testApp)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      id: expect.any(Number),
      userId: buyer.id,
      eventId: event.id,
      tickets: 2,
      totalPrice: 99.98,
      bookedAt: fixedNow.toISOString(),
      status: 'CONFIRMED',
      ticketToken: expect.any(String),
      checkedInAt: null,
    });

    const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
    expect(updatedEvent?.seatsAvailable).toBe(8);
  });
});
