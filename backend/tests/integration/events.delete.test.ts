import request from 'supertest';
import app from '../../src/app';
import { prisma } from '../../src/config/prisma';
import {
  createAdminAndGetToken,
  createUserAndGetToken,
  resetDatabase,
  seedEventInDb,
} from '../helpers/auth.helper';

describe('DELETE /api/events/:id', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('should return 401 when no token is provided', async () => {
    const response = await request(app).delete('/api/events/1');
    expect(response.status).toBe(401);
  });

  it('should return 403 when authenticated user is not an ADMIN', async () => {
    const userToken = await createUserAndGetToken();

    const response = await request(app)
      .delete('/api/events/1')
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(403);
  });

  it('should return 400 when id is invalid', async () => {
    const adminToken = await createAdminAndGetToken();

    const response = await request(app)
      .delete('/api/events/invalid-id')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(400);
  });

  it('should return 404 when event does not exist', async () => {
    const adminToken = await createAdminAndGetToken();

    const response = await request(app)
      .delete('/api/events/99999')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(404);
  });

  it('should return 204 and remove the event when caller is ADMIN', async () => {
    const adminToken = await createAdminAndGetToken();
    const created = await seedEventInDb({ eventCode: 'DEL-1', name: 'Deletable Event' });

    const response = await request(app)
      .delete(`/api/events/${created.id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(204);
    expect(response.text).toBe('');

    const inDb = await prisma.event.findUnique({ where: { id: created.id } });
    expect(inDb).toBeNull();
  });

  it('should return 409 with clear message when deleting an event that has bookings', async () => {
    const adminToken = await createAdminAndGetToken('admin@example.com');
    const userToken = await createUserAndGetToken('buyer@example.com');
    const created = await seedEventInDb({
      eventCode: 'DEL-BOOKED',
      dateTime: new Date('2027-01-15T18:00:00.000Z'),
      seatsAvailable: 50,
    });

    const bookRes = await request(app)
      .post(`/api/events/${created.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 });
    expect(bookRes.status).toBe(201);

    const response = await request(app)
      .delete(`/api/events/${created.id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(409);
    expect(response.body.message).toMatch(/booking/i);

    const inDb = await prisma.event.findUnique({ where: { id: created.id } });
    expect(inDb).not.toBeNull();
  });
});
