import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';
import {
  createAdminAndGetToken,
  createUserAndGetToken,
  resetDatabase,
  seedEventInDb,
} from '../helpers/auth.helper';

describe('GET /api/admin/bookings', () => {
  let currentNow = new Date('2026-06-01T12:00:00.000Z');
  const testApp = createApp({
    clock: { now: () => currentNow },
  });

  beforeEach(async () => {
    currentNow = new Date('2026-06-01T12:00:00.000Z');
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('should return 401 without token and 403 for non-admin user', async () => {
    const userToken = await createUserAndGetToken();

    const unauth = await request(testApp).get('/api/admin/bookings');
    expect(unauth.status).toBe(401);

    const nonAdmin = await request(testApp)
      .get('/api/admin/bookings')
      .set('Authorization', `Bearer ${userToken}`);
    expect(nonAdmin.status).toBe(403);
  });

  it('should return 400 when filter ids, status, or pagination params are invalid', async () => {
    const adminToken = await createAdminAndGetToken();

    const invalidQueries = [
      'eventId=abc',
      'eventId=0',
      'userId=-5',
      'status=PENDING',
      'page=0',
      'limit=51',
    ];

    for (const qs of invalidQueries) {
      const res = await request(testApp)
        .get(`/api/admin/bookings?${qs}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(400);
    }
  });

  it('should return newest-first paginated bookings with combinable eventId, userId, and status filters', async () => {
    const adminToken = await createAdminAndGetToken();

    await request(testApp).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
    });
    await request(testApp).post('/api/auth/register').send({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'Password123!',
    });

    const aliceLogin = await request(testApp)
      .post('/api/auth/login')
      .send({ email: 'alice@example.com', password: 'Password123!' });
    const bobLogin = await request(testApp)
      .post('/api/auth/login')
      .send({ email: 'bob@example.com', password: 'Password123!' });

    const aliceId = aliceLogin.body.user.id as number;
    const bobId = bobLogin.body.user.id as number;

    const event1 = await seedEventInDb({
      eventCode: 'BKG-01',
      name: 'Electro Fest',
      venue: 'Dome',
      category: 'concert',
      dateTime: new Date('2026-08-10T19:00:00.000Z'),
      ticketPrice: 50,
      seatsAvailable: 100,
    });
    const event2 = await seedEventInDb({
      eventCode: 'BKG-02',
      name: 'TS Conf',
      venue: 'Hub',
      category: 'conference',
      dateTime: new Date('2026-09-10T10:00:00.000Z'),
      ticketPrice: 120,
      seatsAvailable: 100,
    });

    // Booking 1: Alice, event1, CONFIRMED + checked in
    currentNow = new Date('2026-06-01T10:00:00.000Z');
    const b1 = await request(testApp)
      .post(`/api/events/${event1.id}/book`)
      .set('Authorization', `Bearer ${aliceLogin.body.token}`)
      .send({ tickets: 2 });
    await request(testApp)
      .post('/api/tickets/verify')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ token: b1.body.ticketToken });

    // Booking 2: Alice, event2, CANCELLED
    currentNow = new Date('2026-06-01T11:00:00.000Z');
    const b2 = await request(testApp)
      .post(`/api/events/${event2.id}/book`)
      .set('Authorization', `Bearer ${aliceLogin.body.token}`)
      .send({ tickets: 1 });
    await request(testApp)
      .post(`/api/bookings/${b2.body.id}/cancel`)
      .set('Authorization', `Bearer ${aliceLogin.body.token}`);

    // Booking 3: Bob, event1, CONFIRMED (newest)
    currentNow = new Date('2026-06-01T12:00:00.000Z');
    const b3 = await request(testApp)
      .post(`/api/events/${event1.id}/book`)
      .set('Authorization', `Bearer ${bobLogin.body.token}`)
      .send({ tickets: 3 });

    // Unfiltered page 1 (newest first -> b3, b2)
    const allPage1 = await request(testApp)
      .get('/api/admin/bookings?page=1&limit=2')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(allPage1.status).toBe(200);
    expect(allPage1.body.page).toBe(1);
    expect(allPage1.body.limit).toBe(2);
    expect(allPage1.body.total).toBe(3);
    expect(allPage1.body.totalPages).toBe(2);
    expect(allPage1.body.data.map((row: { id: number }) => row.id)).toEqual([b3.body.id, b2.body.id]);
    expect(allPage1.body.data[0]).toMatchObject({
      id: b3.body.id,
      tickets: 3,
      totalPrice: 150,
      status: 'CONFIRMED',
      checkedInAt: null,
      user: { id: bobId, name: 'Bob', email: 'bob@example.com' },
      event: {
        id: event1.id,
        name: 'Electro Fest',
        eventCode: 'BKG-01',
        venue: 'Dome',
      },
    });
    expect(JSON.stringify(allPage1.body)).not.toContain('passwordHash');

    // Combinable filters: eventId + userId + status
    const combined = await request(testApp)
      .get(`/api/admin/bookings?eventId=${event1.id}&userId=${aliceId}&status=CONFIRMED`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(combined.status).toBe(200);
    expect(combined.body.data).toHaveLength(1);
    expect(combined.body.data[0].id).toBe(b1.body.id);
    expect(combined.body.data[0].checkedInAt).not.toBeNull();

    // Filter by userId + CANCELLED
    const cancelledOnly = await request(testApp)
      .get(`/api/admin/bookings?userId=${aliceId}&status=CANCELLED`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(cancelledOnly.status).toBe(200);
    expect(cancelledOnly.body.data).toHaveLength(1);
    expect(cancelledOnly.body.data[0].id).toBe(b2.body.id);
  });
});
