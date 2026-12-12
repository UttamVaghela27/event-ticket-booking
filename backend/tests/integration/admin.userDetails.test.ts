import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';
import {
  createAdminAndGetToken,
  createUserAndGetToken,
  resetDatabase,
  seedEventInDb,
} from '../helpers/auth.helper';

describe('GET /api/admin/users/:id', () => {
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

    const unauth = await request(testApp).get('/api/admin/users/1');
    expect(unauth.status).toBe(401);

    const nonAdmin = await request(testApp)
      .get('/api/admin/users/1')
      .set('Authorization', `Bearer ${userToken}`);
    expect(nonAdmin.status).toBe(403);
  });

  it('should return 400 for invalid id and 404 for unknown user', async () => {
    const adminToken = await createAdminAndGetToken();

    const badId = await request(testApp)
      .get('/api/admin/users/not-a-number')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(badId.status).toBe(400);

    const notFound = await request(testApp)
      .get('/api/admin/users/999999')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(notFound.status).toBe(404);
  });

  it('should return user details plus newest-first bookings with event info and never passwordHash', async () => {
    const adminToken = await createAdminAndGetToken();

    await request(testApp).post('/api/auth/register').send({
      name: 'Alice Wonder',
      email: 'alice@example.com',
      password: 'Password123!',
    });

    const aliceLogin = await request(testApp)
      .post('/api/auth/login')
      .send({ email: 'alice@example.com', password: 'Password123!' });
    const aliceId = aliceLogin.body.user.id as number;
    const aliceToken = aliceLogin.body.token as string;

    const event1 = await seedEventInDb({
      eventCode: 'UD-01',
      name: 'Synth Night',
      venue: 'Dome',
      category: 'concert',
      dateTime: new Date('2026-08-10T19:00:00.000Z'),
      ticketPrice: 60,
      seatsAvailable: 50,
    });
    const event2 = await seedEventInDb({
      eventCode: 'UD-02',
      name: 'Tech Forum',
      venue: 'Hub',
      category: 'conference',
      dateTime: new Date('2026-09-10T10:00:00.000Z'),
      ticketPrice: 150,
      seatsAvailable: 50,
    });

    currentNow = new Date('2026-06-01T10:00:00.000Z');
    const b1 = await request(testApp)
      .post(`/api/events/${event1.id}/book`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tickets: 2 });

    currentNow = new Date('2026-06-01T11:00:00.000Z');
    const b2 = await request(testApp)
      .post(`/api/events/${event2.id}/book`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tickets: 1 });
    await request(testApp)
      .post(`/api/bookings/${b2.body.id}/cancel`)
      .set('Authorization', `Bearer ${aliceToken}`);

    const res = await request(testApp)
      .get(`/api/admin/users/${aliceId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({
      id: aliceId,
      name: 'Alice Wonder',
      email: 'alice@example.com',
      role: 'USER',
      bookingsCount: 2,
      totalSpent: 120,
    });
    expect(res.body.user.createdAt).toBeDefined();
    expect(res.body.bookings.map((b: { id: number }) => b.id)).toEqual([b2.body.id, b1.body.id]);
    expect(res.body.bookings[0]).toMatchObject({
      id: b2.body.id,
      status: 'CANCELLED',
      tickets: 1,
      totalPrice: 150,
      event: {
        id: event2.id,
        name: 'Tech Forum',
        eventCode: 'UD-02',
        venue: 'Hub',
      },
    });
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
  });
});
