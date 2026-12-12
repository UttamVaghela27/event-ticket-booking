import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';
import {
  createAdminAndGetToken,
  createUserAndGetToken,
  resetDatabase,
  seedEventInDb,
} from '../helpers/auth.helper';

describe('GET /api/admin/users', () => {
  const testApp = createApp({
    clock: { now: () => new Date('2026-06-01T12:00:00.000Z') },
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('should return 401 without token and 403 for non-admin user', async () => {
    const userToken = await createUserAndGetToken();

    const unauth = await request(testApp).get('/api/admin/users');
    expect(unauth.status).toBe(401);

    const nonAdmin = await request(testApp)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${userToken}`);
    expect(nonAdmin.status).toBe(403);
  });

  it('should return 400 when page or limit query params are invalid (limit max 50)', async () => {
    const adminToken = await createAdminAndGetToken();

    const invalidQueries = ['page=0', 'page=-2', 'page=abc', 'limit=0', 'limit=51', 'limit=1.5'];

    for (const qs of invalidQueries) {
      const res = await request(testApp)
        .get(`/api/admin/users?${qs}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(400);
    }
  });

  it('should return paginated users with bookingsCount, CONFIRMED totalSpent, createdAt, case-insensitive search, and never passwordHash', async () => {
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
    const event = await seedEventInDb({
      eventCode: 'USR-EVT-01',
      name: 'Synth Night',
      venue: 'Main Arena',
      category: 'concert',
      dateTime: new Date('2026-08-10T19:00:00.000Z'),
      ticketPrice: 75,
      seatsAvailable: 50,
    });

    await request(testApp)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${aliceLogin.body.token}`)
      .send({ tickets: 2 });

    const cancelledBooking = await request(testApp)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${aliceLogin.body.token}`)
      .send({ tickets: 1 });
    await request(testApp)
      .post(`/api/bookings/${cancelledBooking.body.id}/cancel`)
      .set('Authorization', `Bearer ${aliceLogin.body.token}`);

    const page1 = await request(testApp)
      .get('/api/admin/users?page=1&limit=2')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(page1.status).toBe(200);
    expect(page1.body.data).toHaveLength(2);
    expect(page1.body.page).toBe(1);
    expect(page1.body.limit).toBe(2);
    expect(page1.body.total).toBe(3);
    expect(page1.body.totalPages).toBe(2);
    expect(JSON.stringify(page1.body)).not.toContain('passwordHash');

    const byName = await request(testApp)
      .get('/api/admin/users?search=ALICE')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(byName.status).toBe(200);
    expect(byName.body.data).toHaveLength(1);
    expect(byName.body.data[0]).toMatchObject({
      name: 'Alice Wonder',
      email: 'alice@example.com',
      role: 'USER',
      bookingsCount: 2,
      totalSpent: 150, // Only confirmed 2 * 75 counts; cancelled 1 * 75 excluded
    });
    expect(byName.body.data[0].createdAt).toBeDefined();
    expect(byName.body.data[0]).not.toHaveProperty('passwordHash');

    const byEmail = await request(testApp)
      .get('/api/admin/users?search=CHARLIE@EXAMPLE')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(byEmail.status).toBe(200);
    expect(byEmail.body.data).toHaveLength(1);
    expect(byEmail.body.data[0]).toMatchObject({
      name: 'Charlie Tech',
      email: 'charlie@example.com',
      bookingsCount: 0,
      totalSpent: 0,
    });
  });
});
