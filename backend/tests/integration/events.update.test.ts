import request from 'supertest';
import app from '../../src/app';
import { prisma } from '../../src/config/prisma';
import {
  createAdminAndGetToken,
  createUserAndGetToken,
  resetDatabase,
} from '../helpers/auth.helper';

describe('PUT /api/events/:id', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('should return 401 when no token is provided', async () => {
    const response = await request(app).put('/api/events/1').send({ name: 'New Name' });
    expect(response.status).toBe(401);
  });

  it('should return 403 when authenticated user is not an ADMIN', async () => {
    const userToken = await createUserAndGetToken();

    const response = await request(app)
      .put('/api/events/1')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'New Name' });

    expect(response.status).toBe(403);
  });

  it('should return 404 when event id does not exist', async () => {
    const adminToken = await createAdminAndGetToken();

    const response = await request(app)
      .put('/api/events/99999')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Updated' });

    expect(response.status).toBe(404);
  });

  it('should return 400 when setting negative seatsAvailable, invalid id, or invalid fields', async () => {
    const adminToken = await createAdminAndGetToken();
    const created = await prisma.event.create({
      data: {
        eventCode: 'EVT-1',
        name: 'Concert One',
        venue: 'Hall One',
        category: 'concert',
        dateTime: new Date('2026-08-01T18:00:00.000Z'),
        ticketPrice: 50,
        seatsAvailable: 100,
      },
    });

    const negativeSeats = await request(app)
      .put(`/api/events/${created.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seatsAvailable: -5 });
    expect(negativeSeats.status).toBe(400);

    const invalidId = await request(app)
      .put('/api/events/not-a-number')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Updated' });
    expect(invalidId.status).toBe(400);

    const emptyBody = await request(app)
      .put(`/api/events/${created.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({});
    expect(emptyBody.status).toBe(400);
  });

  it('should return 409 when changing eventCode to one used by another event', async () => {
    const adminToken = await createAdminAndGetToken();
    const first = await prisma.event.create({
      data: {
        eventCode: 'EVT-1',
        name: 'Concert One',
        venue: 'Hall One',
        category: 'concert',
        dateTime: new Date('2026-08-01T18:00:00.000Z'),
        ticketPrice: 50,
        seatsAvailable: 100,
      },
    });
    await prisma.event.create({
      data: {
        eventCode: 'EVT-2',
        name: 'Concert Two',
        venue: 'Hall Two',
        category: 'concert',
        dateTime: new Date('2026-08-02T18:00:00.000Z'),
        ticketPrice: 60,
        seatsAvailable: 120,
      },
    });

    const response = await request(app)
      .put(`/api/events/${first.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: 'EVT-2' });

    expect(response.status).toBe(409);
    expect(response.body.message).toMatch(/eventCode|already/i);
  });

  it('should return 200 and update event details including keeping own eventCode', async () => {
    const adminToken = await createAdminAndGetToken();
    const created = await prisma.event.create({
      data: {
        eventCode: 'EVT-1',
        name: 'Concert One',
        venue: 'Hall One',
        category: 'concert',
        dateTime: new Date('2026-08-01T18:00:00.000Z'),
        ticketPrice: 50,
        seatsAvailable: 100,
      },
    });

    const response = await request(app)
      .put(`/api/events/${created.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'EVT-1',
        name: 'Concert One Deluxe',
        ticketPrice: 75,
        seatsAvailable: 80,
      });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      id: created.id,
      eventCode: 'EVT-1',
      name: 'Concert One Deluxe',
      venue: 'Hall One',
      category: 'concert',
      dateTime: '2026-08-01T18:00:00.000Z',
      ticketPrice: 75,
      seatsAvailable: 80,
    });
  });
});
