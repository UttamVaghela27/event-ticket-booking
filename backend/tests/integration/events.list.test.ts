import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';
import { createUserAndGetToken, resetDatabase } from '../helpers/auth.helper';

describe('GET /api/events', () => {
  const fixedNow = new Date('2026-06-01T12:00:00.000Z');
  const testApp = createApp({ clock: { now: () => fixedNow } });

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('should return 401 when no token is provided', async () => {
    const response = await request(testApp).get('/api/events');
    expect(response.status).toBe(401);
  });

  it('should return only upcoming events sorted by dateTime ascending for authenticated users', async () => {
    const userToken = await createUserAndGetToken();

    await prisma.event.createMany({
      data: [
        {
          eventCode: 'PAST-1',
          name: 'Past Show',
          venue: 'Old Theatre',
          category: 'theatre',
          dateTime: new Date('2026-05-20T19:00:00.000Z'),
          ticketPrice: 30,
          seatsAvailable: 20,
        },
        {
          eventCode: 'NOW-1',
          name: 'Happening Right Now',
          venue: 'Main Stage',
          category: 'concert',
          dateTime: new Date('2026-06-01T12:00:00.000Z'),
          ticketPrice: 40,
          seatsAvailable: 50,
        },
        {
          eventCode: 'FUT-LATE',
          name: 'Later Conference',
          venue: 'Tech Center',
          category: 'conference',
          dateTime: new Date('2026-09-01T09:00:00.000Z'),
          ticketPrice: 120,
          seatsAvailable: 300,
        },
        {
          eventCode: 'FUT-SOON',
          name: 'Sooner Match',
          venue: 'National Stadium',
          category: 'sports',
          dateTime: new Date('2026-06-05T15:00:00.000Z'),
          ticketPrice: 60,
          seatsAvailable: 500,
        },
      ],
    });

    const response = await request(testApp)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(2);
    expect(response.body.map((e: { eventCode: string }) => e.eventCode)).toEqual([
      'FUT-SOON',
      'FUT-LATE',
    ]);
  });
});
