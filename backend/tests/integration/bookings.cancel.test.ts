import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';
import {
  createUserAndGetToken,
  resetDatabase,
  seedEventInDb,
} from '../helpers/auth.helper';

describe('POST /api/bookings/:id/cancel', () => {
  let currentNow = new Date('2026-06-01T12:00:00.000Z');
  const testApp = createApp({ clock: { now: () => currentNow } });

  beforeEach(async () => {
    currentNow = new Date('2026-06-01T12:00:00.000Z');
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('should return 401 when no token is provided', async () => {
    const response = await request(testApp).post('/api/bookings/1/cancel');
    expect(response.status).toBe(401);
  });

  it('should return 400 when booking id is invalid', async () => {
    const userToken = await createUserAndGetToken();

    const response = await request(testApp)
      .post('/api/bookings/abc/cancel')
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(400);
  });

  it('should return 404 when booking does not exist', async () => {
    const userToken = await createUserAndGetToken();

    const response = await request(testApp)
      .post('/api/bookings/99999/cancel')
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(404);
  });

  it('should return 403 when another user tries to cancel someone else booking', async () => {
    const ownerToken = await createUserAndGetToken('owner@example.com');
    const otherToken = await createUserAndGetToken('other@example.com');
    const event = await seedEventInDb({
      eventCode: 'CANC-403',
      dateTime: new Date('2026-07-01T18:00:00.000Z'),
      seatsAvailable: 10,
    });

    const booked = await request(testApp)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ tickets: 2 });

    const response = await request(testApp)
      .post(`/api/bookings/${booked.body.id}/cancel`)
      .set('Authorization', `Bearer ${otherToken}`);

    expect(response.status).toBe(403);

    const dbEvent = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
    expect(dbEvent.seatsAvailable).toBe(8);
  });

  it('should return 400 when the event has already started', async () => {
    const ownerToken = await createUserAndGetToken('owner@example.com');
    const event = await seedEventInDb({
      eventCode: 'CANC-STARTED',
      dateTime: new Date('2026-06-10T18:00:00.000Z'),
      seatsAvailable: 10,
    });

    const booked = await request(testApp)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ tickets: 2 });

    // Advance clock to exact event start time
    currentNow = new Date('2026-06-10T18:00:00.000Z');

    const response = await request(testApp)
      .post(`/api/bookings/${booked.body.id}/cancel`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(response.status).toBe(400);

    const dbEvent = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
    expect(dbEvent.seatsAvailable).toBe(8);
  });

  it('should return 200, mark booking CANCELLED, return tickets atomically, and return 409 on repeat cancel', async () => {
    const ownerToken = await createUserAndGetToken('owner@example.com');
    const event = await seedEventInDb({
      eventCode: 'CANC-OK',
      dateTime: new Date('2026-07-01T18:00:00.000Z'),
      seatsAvailable: 10,
    });

    const booked = await request(testApp)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ tickets: 3 });
    expect(booked.status).toBe(201);

    const cancelRes = await request(testApp)
      .post(`/api/bookings/${booked.body.id}/cancel`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body).toMatchObject({
      id: booked.body.id,
      status: 'CANCELLED',
      tickets: 3,
    });

    const afterCancelEvent = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
    expect(afterCancelEvent.seatsAvailable).toBe(10);

    const repeatCancel = await request(testApp)
      .post(`/api/bookings/${booked.body.id}/cancel`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(repeatCancel.status).toBe(409);
    expect(repeatCancel.body.message).toMatch(/booking already cancelled/i);

    const afterRepeatEvent = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
    expect(afterRepeatEvent.seatsAvailable).toBe(10);
  });
});
