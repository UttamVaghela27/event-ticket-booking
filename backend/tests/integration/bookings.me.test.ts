import request from 'supertest';
import app from '../../src/app';
import { prisma } from '../../src/config/prisma';
import {
  createUserAndGetToken,
  resetDatabase,
  seedEventInDb,
} from '../helpers/auth.helper';

describe('GET /api/bookings/me', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('should return 401 when no token is provided', async () => {
    const response = await request(app).get('/api/bookings/me');
    expect(response.status).toBe(401);
  });

  it('should return empty array when logged-in user has no bookings', async () => {
    const userToken = await createUserAndGetToken('empty@example.com');

    const response = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  it('should return only logged-in user bookings newest first with basic event info', async () => {
    const aliceToken = await createUserAndGetToken('alice@example.com');
    const bobToken = await createUserAndGetToken('bob@example.com');

    const alice = await prisma.user.findUniqueOrThrow({ where: { email: 'alice@example.com' } });
    const bob = await prisma.user.findUniqueOrThrow({ where: { email: 'bob@example.com' } });

    const eventOne = await seedEventInDb({
      eventCode: 'EVT-A',
      name: 'First Show',
      venue: 'Venue A',
      dateTime: new Date('2026-08-01T18:00:00.000Z'),
    });
    const eventTwo = await seedEventInDb({
      eventCode: 'EVT-B',
      name: 'Second Show',
      venue: 'Venue B',
      dateTime: new Date('2026-09-01T19:00:00.000Z'),
    });

    await prisma.booking.create({
      data: {
        userId: alice.id,
        eventId: eventOne.id,
        tickets: 2,
        totalPrice: 100,
        bookedAt: new Date('2026-06-01T10:00:00.000Z'),
        status: 'CONFIRMED',
      },
    });
    await prisma.booking.create({
      data: {
        userId: bob.id,
        eventId: eventOne.id,
        tickets: 1,
        totalPrice: 50,
        bookedAt: new Date('2026-06-01T11:00:00.000Z'),
        status: 'CONFIRMED',
      },
    });
    await prisma.booking.create({
      data: {
        userId: alice.id,
        eventId: eventTwo.id,
        tickets: 3,
        totalPrice: 150,
        bookedAt: new Date('2026-06-01T12:00:00.000Z'),
        status: 'CONFIRMED',
      },
    });

    const aliceRes = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${aliceToken}`);

    expect(aliceRes.status).toBe(200);
    expect(aliceRes.body).toHaveLength(2);
    expect(aliceRes.body[0]).toMatchObject({
      userId: alice.id,
      eventId: eventTwo.id,
      tickets: 3,
      totalPrice: 150,
      status: 'CONFIRMED',
      event: {
        eventCode: 'EVT-B',
        name: 'Second Show',
        venue: 'Venue B',
        dateTime: '2026-09-01T19:00:00.000Z',
      },
    });
    expect(aliceRes.body[1]).toMatchObject({
      userId: alice.id,
      eventId: eventOne.id,
      tickets: 2,
      totalPrice: 100,
      status: 'CONFIRMED',
      event: {
        eventCode: 'EVT-A',
        name: 'First Show',
        venue: 'Venue A',
        dateTime: '2026-08-01T18:00:00.000Z',
      },
    });

    const bobRes = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${bobToken}`);
    expect(bobRes.status).toBe(200);
    expect(bobRes.body).toHaveLength(1);
    expect(bobRes.body[0].userId).toBe(bob.id);
  });
});
