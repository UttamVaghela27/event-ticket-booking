import request from 'supertest';
import app from '../../src/app';
import { prisma } from '../../src/config/prisma';
import {
  createAdminAndGetToken,
  createUserAndGetToken,
  resetDatabase,
  seedEventInDb,
} from '../helpers/auth.helper';

describe('POST /api/events/:id/add-seats', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('should return 401 when no token is provided', async () => {
    const response = await request(app).post('/api/events/1/add-seats').send({ seats: 50 });
    expect(response.status).toBe(401);
  });

  it('should return 403 when authenticated user is not an ADMIN', async () => {
    const userToken = await createUserAndGetToken();

    const response = await request(app)
      .post('/api/events/1/add-seats')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seats: 50 });

    expect(response.status).toBe(403);
  });

  it('should return 400 when seats is not a whole number >= 1 or id is invalid', async () => {
    const adminToken = await createAdminAndGetToken();
    const created = await seedEventInDb({ eventCode: 'SEAT-1', seatsAvailable: 100 });

    const zeroSeats = await request(app)
      .post(`/api/events/${created.id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 0 });
    expect(zeroSeats.status).toBe(400);

    const negativeSeats = await request(app)
      .post(`/api/events/${created.id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: -10 });
    expect(negativeSeats.status).toBe(400);

    const fractionalSeats = await request(app)
      .post(`/api/events/${created.id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 12.5 });
    expect(fractionalSeats.status).toBe(400);

    const missingSeats = await request(app)
      .post(`/api/events/${created.id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({});
    expect(missingSeats.status).toBe(400);

    const invalidId = await request(app)
      .post('/api/events/abc/add-seats')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 10 });
    expect(invalidId.status).toBe(400);
  });

  it('should return 404 when event does not exist', async () => {
    const adminToken = await createAdminAndGetToken();

    const response = await request(app)
      .post('/api/events/99999/add-seats')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });

    expect(response.status).toBe(404);
  });

  it('should return 200 and increase seatsAvailable when caller is ADMIN', async () => {
    const adminToken = await createAdminAndGetToken();
    const created = await seedEventInDb({ eventCode: 'SEAT-2', seatsAvailable: 100 });

    const response = await request(app)
      .post(`/api/events/${created.id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });

    expect(response.status).toBe(200);
    expect(response.body.seatsAvailable).toBe(150);

    const inDb = await prisma.event.findUnique({ where: { id: created.id } });
    expect(inDb?.seatsAvailable).toBe(150);
  });
});
