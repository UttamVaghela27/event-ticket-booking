import request from 'supertest';
import app from '../../src/app';
import { prisma } from '../../src/config/prisma';
import {
  createAdminAndGetToken,
  createUserAndGetToken,
  resetDatabase,
} from '../helpers/auth.helper';

describe('POST /api/events', () => {
  const validPayload = {
    eventCode: 'CONC-101',
    name: 'Indie Night Live',
    venue: 'Grand Hall',
    category: 'concert',
    dateTime: '2026-08-10T20:00:00.000Z',
    ticketPrice: 49.99,
    seatsAvailable: 150,
  };

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('should return 401 when no token is provided', async () => {
    const response = await request(app).post('/api/events').send(validPayload);
    expect(response.status).toBe(401);
  });

  it('should return 403 when authenticated user is not an ADMIN', async () => {
    const userToken = await createUserAndGetToken();

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send(validPayload);

    expect(response.status).toBe(403);
  });

  it('should return 201 and create event when caller is ADMIN with valid payload', async () => {
    const adminToken = await createAdminAndGetToken();

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(validPayload);

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      id: expect.any(Number),
      ...validPayload,
    });
  });

  it('should return 400 for invalid category, negative price, non-integer seats, or invalid ISO dateTime', async () => {
    const adminToken = await createAdminAndGetToken();

    const badCategory = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...validPayload, category: 'festival' });
    expect(badCategory.status).toBe(400);

    const negativePrice = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...validPayload, ticketPrice: -5 });
    expect(negativePrice.status).toBe(400);

    const fractionalSeats = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...validPayload, seatsAvailable: 10.5 });
    expect(fractionalSeats.status).toBe(400);

    const negativeSeats = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...validPayload, seatsAvailable: -1 });
    expect(negativeSeats.status).toBe(400);

    const badDate = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...validPayload, dateTime: 'not-a-date' });
    expect(badDate.status).toBe(400);

    const missingField = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: 'X1' });
    expect(missingField.status).toBe(400);
  });

  it('should return 409 with clear message when eventCode already exists', async () => {
    const adminToken = await createAdminAndGetToken();

    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(validPayload);

    const duplicate = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...validPayload, name: 'Different Name' });

    expect(duplicate.status).toBe(409);
    expect(duplicate.body.message).toMatch(/eventCode|already/i);
  });
});
