import { randomUUID } from 'crypto';
import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';
import {
  createAdminAndGetToken,
  createUserAndGetToken,
  resetDatabase,
  seedEventInDb,
} from '../helpers/auth.helper';

describe('POST /api/tickets/verify', () => {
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
    const response = await request(testApp).post('/api/tickets/verify').send({ token: 'abc' });
    expect(response.status).toBe(401);
  });

  it('should return 403 when non-admin user attempts to verify a ticket', async () => {
    const userToken = await createUserAndGetToken('user@example.com');

    const response = await request(testApp)
      .post('/api/tickets/verify')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ token: randomUUID() });

    expect(response.status).toBe(403);
  });

  it('should return 400 when token field is missing from request body', async () => {
    const adminToken = await createAdminAndGetToken();

    const response = await request(testApp)
      .post('/api/tickets/verify')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({});

    expect(response.status).toBe(400);
  });

  it('should return INVALID for malformed ticket token and NOT_FOUND for unknown UUID', async () => {
    const adminToken = await createAdminAndGetToken();

    const invalidRes = await request(testApp)
      .post('/api/tickets/verify')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ token: 'not-a-valid-token' });

    expect(invalidRes.status).toBe(200);
    expect(invalidRes.body.result).toBe('INVALID');

    const notFoundRes = await request(testApp)
      .post('/api/tickets/verify')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ token: randomUUID() });

    expect(notFoundRes.status).toBe(200);
    expect(notFoundRes.body.result).toBe('NOT_FOUND');
  });

  it('should return ALLOWED on first scan and ALREADY_USED on subsequent scan', async () => {
    const adminToken = await createAdminAndGetToken();
    const userToken = await createUserAndGetToken('attendee@example.com');
    const event = await seedEventInDb({
      eventCode: 'VER-01',
      name: 'Neon Night',
      dateTime: new Date('2026-07-01T20:00:00.000Z'),
      seatsAvailable: 50,
    });

    const booked = await request(testApp)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 3 });
    const ticketToken = booked.body.ticketToken as string;

    const firstScanAt = new Date('2026-07-01T19:30:00.000Z');
    currentNow = firstScanAt;

    const firstVerify = await request(testApp)
      .post('/api/tickets/verify')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ token: ticketToken });

    expect(firstVerify.status).toBe(200);
    expect(firstVerify.body).toMatchObject({
      result: 'ALLOWED',
      bookingId: booked.body.id,
      eventName: 'Neon Night',
      eventCode: 'VER-01',
      attendeeName: 'Regular User',
      tickets: 3,
      checkedInAt: firstScanAt.toISOString(),
    });

    currentNow = new Date('2026-07-01T19:35:00.000Z');

    const secondVerify = await request(testApp)
      .post('/api/tickets/verify')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ token: ticketToken });

    expect(secondVerify.status).toBe(200);
    expect(secondVerify.body).toMatchObject({
      result: 'ALREADY_USED',
      bookingId: booked.body.id,
      eventName: 'Neon Night',
      attendeeName: 'Regular User',
      tickets: 3,
      checkedInAt: firstScanAt.toISOString(),
    });
  });

  it('should return CANCELLED when verifying a cancelled booking token', async () => {
    const adminToken = await createAdminAndGetToken();
    const userToken = await createUserAndGetToken('attendee@example.com');
    const event = await seedEventInDb({
      eventCode: 'VER-CANC',
      name: 'Cancelled Gig',
      dateTime: new Date('2026-07-01T20:00:00.000Z'),
      seatsAvailable: 50,
    });

    const booked = await request(testApp)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });
    const ticketToken = booked.body.ticketToken as string;

    await request(testApp)
      .post(`/api/bookings/${booked.body.id}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);

    const verifyRes = await request(testApp)
      .post('/api/tickets/verify')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ token: ticketToken });

    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body).toMatchObject({
      result: 'CANCELLED',
      bookingId: booked.body.id,
      eventName: 'Cancelled Gig',
    });
  });
});
