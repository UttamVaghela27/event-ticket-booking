import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/config/prisma';

describe('GET /health', () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('should return 200 OK with service and database health status', async () => {
    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      status: 'ok',
      database: 'connected',
      timestamp: expect.any(String),
    });
    expect(Number.isNaN(Date.parse(response.body.timestamp))).toBe(false);
  });

  it('should return 503 Service Unavailable when the database check fails', async () => {
    jest
      .spyOn(prisma, '$queryRaw')
      .mockRejectedValueOnce(new Error('Database connection failed'));

    const response = await request(app).get('/health');

    expect(response.status).toBe(503);
    expect(response.body).toEqual({
      status: 'error',
      database: 'disconnected',
      timestamp: expect.any(String),
    });
  });
});
