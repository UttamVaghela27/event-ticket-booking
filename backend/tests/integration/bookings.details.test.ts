import request from 'supertest';
import app from '../../src/app';
import { prisma } from '../../src/config/prisma';
import {
  createUserAndGetToken,
  resetDatabase,
  seedEventInDb,
} from '../helpers/auth.helper';

describe('GET /api/bookings/:id', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('should return 401 when no token is provided', async () => {
    const response = await request(app).get('/api/bookings/1');
    expect(response.status).toBe(401);
  });

  it('should return 400 when booking id is invalid', async () => {
    const userToken = await createUserAndGetToken();
    const response = await request(app)
      .get('/api/bookings/invalid')
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(400);
  });

  it('should return 404 when booking does not exist', async () => {
    const userToken = await createUserAndGetToken();
    const response = await request(app)
      .get('/api/bookings/99999')
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(404);
  });

  it('should return 403 when another user requests someone else booking', async () => {
    const ownerToken = await createUserAndGetToken('owner@example.com');
    const otherToken = await createUserAndGetToken('other@example.com');
    const event = await seedEventInDb({
      eventCode: 'DET-403',
      dateTime: new Date('2027-07-01T18:00:00.000Z'),
      seatsAvailable: 10,
    });

    const booked = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ tickets: 2 });

    const response = await request(app)
      .get(`/api/bookings/${booked.body.id}`)
      .set('Authorization', `Bearer ${otherToken}`);

    expect(response.status).toBe(403);
  });

  it('should return 200 with ticketToken and event details for CONFIRMED booking, and omit ticketToken for CANCELLED', async () => {
    const ownerToken = await createUserAndGetToken('owner@example.com');
    const event = await seedEventInDb({
      eventCode: 'DET-200',
      name: 'Neon Synth Concert',
      venue: 'Cyber Hall',
      category: 'concert',
      dateTime: new Date('2027-07-01T18:00:00.000Z'),
      ticketPrice: 60,
      seatsAvailable: 10,
    });

    const booked = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ tickets: 2 });

    const confirmedRes = await request(app)
      .get(`/api/bookings/${booked.body.id}`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(confirmedRes.status).toBe(200);
    expect(confirmedRes.body).toMatchObject({
      id: booked.body.id,
      tickets: 2,
      totalPrice: 120,
      status: 'CONFIRMED',
      ticketToken: expect.any(String),
      checkedInAt: null,
      event: {
        eventCode: 'DET-200',
        name: 'Neon Synth Concert',
        venue: 'Cyber Hall',
        category: 'concert',
      },
    });
    expect(confirmedRes.body.ticketToken).toBeTruthy();

    // Cancel the booking -> ticketToken must no longer be exposed
    await request(app)
      .post(`/api/bookings/${booked.body.id}/cancel`)
      .set('Authorization', `Bearer ${ownerToken}`);

    const cancelledRes = await request(app)
      .get(`/api/bookings/${booked.body.id}`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(cancelledRes.status).toBe(200);
    expect(cancelledRes.body.status).toBe('CANCELLED');
    expect(cancelledRes.body.ticketToken).toBeNull();
  });
});
