import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';
import {
  createAdminAndGetToken,
  createUserAndGetToken,
  resetDatabase,
  seedEventInDb,
} from '../helpers/auth.helper';

describe('Admin Overview Endpoints (/api/admin/*)', () => {
  const testApp = createApp({
    clock: { now: () => new Date('2026-06-01T12:00:00.000Z') },
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  async function seedAdminDataset() {
    const adminToken = await createAdminAndGetToken();

    await request(testApp).post('/api/auth/register').send({
      name: 'Alice Wonder',
      email: 'alice@example.com',
      password: 'Password123!',
    });
    await request(testApp).post('/api/auth/register').send({
      name: 'Bob Builder',
      email: 'bob@example.com',
      password: 'Password123!',
    });
    await request(testApp).post('/api/auth/register').send({
      name: 'Charlie Tech',
      email: 'charlie@example.com',
      password: 'Password123!',
    });

    const aliceLogin = await request(testApp)
      .post('/api/auth/login')
      .send({ email: 'alice@example.com', password: 'Password123!' });
    const bobLogin = await request(testApp)
      .post('/api/auth/login')
      .send({ email: 'bob@example.com', password: 'Password123!' });

    const aliceToken = aliceLogin.body.token as string;
    const aliceId = aliceLogin.body.user.id as number;
    const bobToken = bobLogin.body.token as string;
    const bobId = bobLogin.body.user.id as number;

    const event1 = await seedEventInDb({
      eventCode: 'EVT-101',
      name: 'Synthwave Live',
      venue: 'Main Arena',
      category: 'concert',
      dateTime: new Date('2026-08-10T19:00:00.000Z'),
      ticketPrice: 50,
      seatsAvailable: 100,
    });
    const event2 = await seedEventInDb({
      eventCode: 'EVT-102',
      name: 'TypeScript Conf',
      venue: 'Tech Hall',
      category: 'conference',
      dateTime: new Date('2026-09-12T10:00:00.000Z'),
      ticketPrice: 120,
      seatsAvailable: 80,
    });

    // Alice books 2 tickets on event1 (confirmed + checked in) and 1 ticket on event2 (cancelled)
    const b1 = await request(testApp)
      .post(`/api/events/${event1.id}/book`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tickets: 2 });
    const b2 = await request(testApp)
      .post(`/api/events/${event2.id}/book`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tickets: 1 });
    await request(testApp)
      .post(`/api/bookings/${b2.body.id}/cancel`)
      .set('Authorization', `Bearer ${aliceToken}`);

    // Verify b1 ticket token via admin
    await request(testApp)
      .post('/api/tickets/verify')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ token: b1.body.ticketToken });

    // Bob books 3 tickets on event1 (confirmed, not checked in)
    const b3 = await request(testApp)
      .post(`/api/events/${event1.id}/book`)
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ tickets: 3 });

    return {
      adminToken,
      aliceToken,
      aliceId,
      bobId,
      event1,
      event2,
      bookingIds: { b1: b1.body.id as number, b2: b2.body.id as number, b3: b3.body.id as number },
    };
  }

  it('rejects unauthenticated and non-admin requests across all /api/admin endpoints', async () => {
    const userToken = await createUserAndGetToken();

    const endpoints = [
      '/api/admin/stats',
      '/api/admin/users',
      '/api/admin/users/1',
      '/api/admin/bookings',
      '/api/admin/events/1/attendees',
    ];

    for (const url of endpoints) {
      const unauth = await request(testApp).get(url);
      expect(unauth.status).toBe(401);

      const nonAdmin = await request(testApp)
        .get(url)
        .set('Authorization', `Bearer ${userToken}`);
      expect(nonAdmin.status).toBe(403);
    }
  });

  it('GET /api/admin/stats returns aggregated metrics excluding cancelled revenue/tickets', async () => {
    const { adminToken } = await seedAdminDataset();

    const res = await request(testApp)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      totalUsers: 3,
      totalEvents: 2,
      totalBookings: 3,
      ticketsSold: 5, // Alice (2) + Bob (3); cancelled booking excluded
      totalRevenue: 250, // 5 * 50
      checkedInCount: 1,
    });
  });

  it('GET /api/admin/users supports pagination, debounced search, spent stats, and hides passwordHash', async () => {
    const { adminToken } = await seedAdminDataset();

    const page1 = await request(testApp)
      .get('/api/admin/users?page=1&limit=2')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(page1.status).toBe(200);
    expect(page1.body.users).toHaveLength(2);
    expect(page1.body.pagination).toEqual({
      page: 1,
      limit: 2,
      total: 3,
      totalPages: 2,
    });
    expect(page1.body.users[0]).not.toHaveProperty('passwordHash');
    expect(page1.body.users[0]).toHaveProperty('createdAt');

    const searchRes = await request(testApp)
      .get('/api/admin/users?search=ALICE')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(searchRes.status).toBe(200);
    expect(searchRes.body.users).toHaveLength(1);
    expect(searchRes.body.users[0]).toMatchObject({
      name: 'Alice Wonder',
      email: 'alice@example.com',
      bookingsCount: 2,
      totalSpent: 100, // Only confirmed bookings count toward totalSpent
    });
    expect(searchRes.body.users[0]).not.toHaveProperty('passwordHash');

    const invalidRes = await request(testApp)
      .get('/api/admin/users?page=0')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(invalidRes.status).toBe(400);
  });

  it('GET /api/admin/users/:id returns user details with bookings or 400/404', async () => {
    const { adminToken, aliceId } = await seedAdminDataset();

    const res = await request(testApp)
      .get(`/api/admin/users/${aliceId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({
      id: aliceId,
      name: 'Alice Wonder',
      email: 'alice@example.com',
      bookingsCount: 2,
      totalSpent: 100,
    });
    expect(res.body.user).not.toHaveProperty('passwordHash');
    expect(res.body.bookings).toHaveLength(2);
    expect(res.body.bookings[0]).toHaveProperty('event');

    const badId = await request(testApp)
      .get('/api/admin/users/abc')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(badId.status).toBe(400);

    const notFound = await request(testApp)
      .get('/api/admin/users/999999')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(notFound.status).toBe(404);
  });

  it('GET /api/admin/bookings returns paginated bookings filterable by eventId and status', async () => {
    const { adminToken, event1, event2 } = await seedAdminDataset();

    const allRes = await request(testApp)
      .get('/api/admin/bookings?page=1&limit=2')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(allRes.status).toBe(200);
    expect(allRes.body.bookings).toHaveLength(2);
    expect(allRes.body.pagination).toEqual({
      page: 1,
      limit: 2,
      total: 3,
      totalPages: 2,
    });
    expect(allRes.body.bookings[0].user).not.toHaveProperty('passwordHash');
    expect(allRes.body.bookings[0].event).toHaveProperty('name');

    const filteredRes = await request(testApp)
      .get(`/api/admin/bookings?eventId=${event2.id}&status=CANCELLED`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(filteredRes.status).toBe(200);
    expect(filteredRes.body.bookings).toHaveLength(1);
    expect(filteredRes.body.bookings[0]).toMatchObject({
      status: 'CANCELLED',
      event: { id: event2.id, name: 'TypeScript Conf' },
    });

    const event1Confirmed = await request(testApp)
      .get(`/api/admin/bookings?eventId=${event1.id}&status=CONFIRMED`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(event1Confirmed.status).toBe(200);
    expect(event1Confirmed.body.bookings).toHaveLength(2);

    const badStatus = await request(testApp)
      .get('/api/admin/bookings?status=PENDING')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(badStatus.status).toBe(400);
  });

  it('GET /api/admin/events/:id/attendees returns summary cards and attendee list', async () => {
    const { adminToken, event1 } = await seedAdminDataset();

    const res = await request(testApp)
      .get(`/api/admin/events/${event1.id}/attendees`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.event).toMatchObject({
      id: event1.id,
      name: 'Synthwave Live',
      eventCode: 'EVT-101',
    });
    expect(res.body.summary).toEqual({
      totalBookings: 2,
      confirmedBookings: 2,
      cancelledBookings: 0,
      totalTicketsSold: 5,
      checkedInCount: 1,
      totalRevenue: 250,
    });
    expect(res.body.attendees).toHaveLength(2);
    expect(res.body.attendees[0]).toHaveProperty('email');
    expect(res.body.attendees[0]).not.toHaveProperty('passwordHash');

    const notFound = await request(testApp)
      .get('/api/admin/events/999999/attendees')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(notFound.status).toBe(404);
  });
});
