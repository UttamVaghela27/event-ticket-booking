import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';
import {
  createAdminAndGetToken,
  createUserAndGetToken,
  resetDatabase,
  seedEventInDb,
} from '../helpers/auth.helper';

describe('GET /api/admin/stats', () => {
  const testApp = createApp({
    clock: { now: () => new Date('2026-06-01T12:00:00.000Z') },
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('should return 401 when unauthenticated and 403 for non-admin user', async () => {
    const userToken = await createUserAndGetToken();

    const unauth = await request(testApp).get('/api/admin/stats');
    expect(unauth.status).toBe(401);

    const nonAdmin = await request(testApp)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${userToken}`);
    expect(nonAdmin.status).toBe(403);
  });

  it('should return zeroed metrics when database has no users, events, or bookings except admin', async () => {
    const adminToken = await createAdminAndGetToken();

    const res = await request(testApp)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      totalUsers: 0,
      totalEvents: 0,
      totalBookings: 0,
      confirmedBookings: 0,
      cancelledBookings: 0,
      ticketsSold: 0,
      revenue: 0,
      checkedInCount: 0,
    });
  });

  it('should aggregate USER count, confirmed/cancelled bookings, ticketsSold, revenue, and checkedInCount accurately', async () => {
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

    const event1 = await seedEventInDb({
      eventCode: 'STAT-01',
      name: 'Concert One',
      venue: 'Arena',
      category: 'concert',
      dateTime: new Date('2026-08-10T19:00:00.000Z'),
      ticketPrice: 50,
      seatsAvailable: 100,
    });
    const event2 = await seedEventInDb({
      eventCode: 'STAT-02',
      name: 'Conf Two',
      venue: 'Hall',
      category: 'conference',
      dateTime: new Date('2026-09-10T10:00:00.000Z'),
      ticketPrice: 120,
      seatsAvailable: 50,
    });

    const b1 = await request(testApp)
      .post(`/api/events/${event1.id}/book`)
      .set('Authorization', `Bearer ${aliceLogin.body.token}`)
      .send({ tickets: 2 });
    const b2 = await request(testApp)
      .post(`/api/events/${event2.id}/book`)
      .set('Authorization', `Bearer ${aliceLogin.body.token}`)
      .send({ tickets: 1 });
    await request(testApp)
      .post(`/api/bookings/${b2.body.id}/cancel`)
      .set('Authorization', `Bearer ${aliceLogin.body.token}`);

    await request(testApp)
      .post('/api/tickets/verify')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ token: b1.body.ticketToken });

    await request(testApp)
      .post(`/api/events/${event1.id}/book`)
      .set('Authorization', `Bearer ${bobLogin.body.token}`)
      .send({ tickets: 3 });

    const res = await request(testApp)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      totalUsers: 2, // Only USER accounts; ADMIN excluded
      totalEvents: 2,
      totalBookings: 3,
      confirmedBookings: 2,
      cancelledBookings: 1,
      ticketsSold: 5, // 2 + 3 confirmed
      revenue: 250, // 5 * 50; cancelled $120 excluded
      checkedInCount: 1,
    });
  });
});
