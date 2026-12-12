import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';
import {
  createAdminAndGetToken,
  createUserAndGetToken,
  resetDatabase,
  seedEventInDb,
} from '../helpers/auth.helper';

describe('GET /api/admin/events/:id/attendees', () => {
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

    const unauth = await request(testApp).get('/api/admin/events/1/attendees');
    expect(unauth.status).toBe(401);

    const nonAdmin = await request(testApp)
      .get('/api/admin/events/1/attendees')
      .set('Authorization', `Bearer ${userToken}`);
    expect(nonAdmin.status).toBe(403);
  });

  it('should return 400 for invalid id and 404 for unknown event', async () => {
    const adminToken = await createAdminAndGetToken();

    const badId = await request(testApp)
      .get('/api/admin/events/invalid/attendees')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(badId.status).toBe(400);

    const notFound = await request(testApp)
      .get('/api/admin/events/999999/attendees')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(notFound.status).toBe(404);
  });

  it('should return event info, summary, and only CONFIRMED bookings with user contact and checkedInAt', async () => {
    const adminToken = await createAdminAndGetToken();

    await request(testApp).post('/api/auth/register').send({
      name: 'Alice CheckedIn',
      email: 'alice@example.com',
      password: 'Password123!',
    });
    await request(testApp).post('/api/auth/register').send({
      name: 'Bob Pending',
      email: 'bob@example.com',
      password: 'Password123!',
    });
    await request(testApp).post('/api/auth/register').send({
      name: 'Charlie Cancelled',
      email: 'charlie@example.com',
      password: 'Password123!',
    });

    const aliceLogin = await request(testApp)
      .post('/api/auth/login')
      .send({ email: 'alice@example.com', password: 'Password123!' });
    const bobLogin = await request(testApp)
      .post('/api/auth/login')
      .send({ email: 'bob@example.com', password: 'Password123!' });
    const charlieLogin = await request(testApp)
      .post('/api/auth/login')
      .send({ email: 'charlie@example.com', password: 'Password123!' });

    const event = await seedEventInDb({
      eventCode: 'ATT-100',
      name: 'Neon Galaxy Show',
      venue: 'Starlight Dome',
      category: 'concert',
      dateTime: new Date('2026-08-20T20:00:00.000Z'),
      ticketPrice: 75,
      seatsAvailable: 100,
    });

    // Alice books 2 tickets & checks in
    const b1 = await request(testApp)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${aliceLogin.body.token}`)
      .send({ tickets: 2 });
    await request(testApp)
      .post('/api/tickets/verify')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ token: b1.body.ticketToken });

    // Bob books 3 tickets (confirmed, not checked in)
    await request(testApp)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${bobLogin.body.token}`)
      .send({ tickets: 3 });

    // Charlie books 4 tickets and cancels (must be excluded from attendees & summary)
    const b3 = await request(testApp)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${charlieLogin.body.token}`)
      .send({ tickets: 4 });
    await request(testApp)
      .post(`/api/bookings/${b3.body.id}/cancel`)
      .set('Authorization', `Bearer ${charlieLogin.body.token}`);

    const res = await request(testApp)
      .get(`/api/admin/events/${event.id}/attendees`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.event).toMatchObject({
      id: event.id,
      eventCode: 'ATT-100',
      name: 'Neon Galaxy Show',
      venue: 'Starlight Dome',
    });
    expect(res.body.summary).toEqual({
      totalBookings: 2,
      ticketsSold: 5,
      checkedIn: 1,
    });
    expect(res.body.attendees).toHaveLength(2);
    expect(res.body.attendees.some((a: { email: string }) => a.email === 'charlie@example.com')).toBe(
      false,
    );

    const aliceRow = res.body.attendees.find(
      (a: { email: string }) => a.email === 'alice@example.com',
    );
    expect(aliceRow).toMatchObject({
      name: 'Alice CheckedIn',
      email: 'alice@example.com',
      tickets: 2,
    });
    expect(aliceRow.checkedInAt).not.toBeNull();
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
  });
});
