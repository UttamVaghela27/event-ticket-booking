import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';

describe('CORS middleware', () => {
  const originalCorsOrigin = process.env.CORS_ORIGIN;

  afterEach(() => {
    if (originalCorsOrigin === undefined) {
      delete process.env.CORS_ORIGIN;
    } else {
      process.env.CORS_ORIGIN = originalCorsOrigin;
    }
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('responds to OPTIONS preflight with CORS headers when CORS_ORIGIN is unset', async () => {
    delete process.env.CORS_ORIGIN;
    const testApp = createApp();

    const response = await request(testApp)
      .options('/api/auth/login')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'Content-Type,Authorization');

    expect(response.status).toBe(204);
    expect(response.headers['access-control-allow-origin']).toBe('*');
    expect(response.headers['access-control-allow-methods']).toContain('POST');
    expect(response.headers['access-control-allow-headers']).toContain('Authorization');
  });

  it('echoes allowed origin when CORS_ORIGIN restricts origins', async () => {
    process.env.CORS_ORIGIN = 'http://localhost:5173,https://eventpass.example.com';
    const testApp = createApp();

    const allowedResponse = await request(testApp)
      .get('/health')
      .set('Origin', 'https://eventpass.example.com');

    expect(allowedResponse.headers['access-control-allow-origin']).toBe(
      'https://eventpass.example.com',
    );

    const blockedResponse = await request(testApp)
      .get('/health')
      .set('Origin', 'https://evil.example.com');

    expect(blockedResponse.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('matches Vercel origin even when CORS_ORIGIN includes a trailing slash', async () => {
    process.env.CORS_ORIGIN = 'https://event-ticket-booking-frontend-roan.vercel.app/';
    const testApp = createApp();

    const response = await request(testApp)
      .get('/health')
      .set('Origin', 'https://event-ticket-booking-frontend-roan.vercel.app');

    expect(response.headers['access-control-allow-origin']).toBe(
      'https://event-ticket-booking-frontend-roan.vercel.app',
    );
  });
});
