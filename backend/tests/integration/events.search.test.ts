import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';
import { createUserAndGetToken, resetDatabase } from '../helpers/auth.helper';

describe('GET /api/events/search', () => {
  const fixedNow = new Date('2026-06-01T12:00:00.000Z');
  const testApp = createApp({ clock: { now: () => fixedNow } });

  beforeEach(async () => {
    await resetDatabase();

    await prisma.event.createMany({
      data: [
        {
          eventCode: 'PAST-ROCK',
          name: 'Classic Rock Night',
          venue: 'Madison Square Arena',
          category: 'concert',
          dateTime: new Date('2026-04-15T20:00:00.000Z'),
          ticketPrice: 45,
          seatsAvailable: 100,
        },
        {
          eventCode: 'FUT-ROCK',
          name: 'Summer Rock Festival',
          venue: 'Madison Square Arena',
          category: 'concert',
          dateTime: new Date('2026-07-10T19:00:00.000Z'),
          ticketPrice: 80,
          seatsAvailable: 200,
        },
        {
          eventCode: 'FUT-TECH',
          name: 'TypeScript Conf',
          venue: 'Downtown Convention Hall',
          category: 'conference',
          dateTime: new Date('2026-08-20T09:00:00.000Z'),
          ticketPrice: 150,
          seatsAvailable: 300,
        },
        {
          eventCode: 'FUT-SPORT',
          name: 'City Derby Finals',
          venue: 'Grand Sports Arena',
          category: 'sports',
          dateTime: new Date('2026-06-25T16:00:00.000Z'),
          ticketPrice: 55,
          seatsAvailable: 500,
        },
      ],
    });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('should return 401 when no token is provided', async () => {
    const response = await request(testApp).get('/api/events/search');
    expect(response.status).toBe(401);
  });

  it('should search upcoming events only by default and support case-insensitive partial name and venue', async () => {
    const userToken = await createUserAndGetToken();

    const byName = await request(testApp)
      .get('/api/events/search?name=rock')
      .set('Authorization', `Bearer ${userToken}`);
    expect(byName.status).toBe(200);
    expect(byName.body.map((e: { eventCode: string }) => e.eventCode)).toEqual(['FUT-ROCK']);

    const byVenue = await request(testApp)
      .get('/api/events/search?venue=arena')
      .set('Authorization', `Bearer ${userToken}`);
    expect(byVenue.status).toBe(200);
    expect(byVenue.body.map((e: { eventCode: string }) => e.eventCode)).toEqual([
      'FUT-SPORT',
      'FUT-ROCK',
    ]);
  });

  it('should include past events when dateFrom is explicitly in the past', async () => {
    const userToken = await createUserAndGetToken();

    const response = await request(testApp)
      .get('/api/events/search?name=rock&dateFrom=2026-01-01T00:00:00.000Z')
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.map((e: { eventCode: string }) => e.eventCode)).toEqual([
      'PAST-ROCK',
      'FUT-ROCK',
    ]);
  });

  it('should combine category, dateTo, minPrice, and maxPrice filters', async () => {
    const userToken = await createUserAndGetToken();

    const response = await request(testApp)
      .get(
        '/api/events/search?venue=arena&minPrice=50&maxPrice=70&category=sports&dateTo=2026-07-01T00:00:00.000Z',
      )
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.map((e: { eventCode: string }) => e.eventCode)).toEqual(['FUT-SPORT']);
  });

  it('should return 400 for invalid query parameters', async () => {
    const userToken = await createUserAndGetToken();

    const badCategory = await request(testApp)
      .get('/api/events/search?category=invalid')
      .set('Authorization', `Bearer ${userToken}`);
    expect(badCategory.status).toBe(400);

    const badMinPrice = await request(testApp)
      .get('/api/events/search?minPrice=abc')
      .set('Authorization', `Bearer ${userToken}`);
    expect(badMinPrice.status).toBe(400);

    const negativeMaxPrice = await request(testApp)
      .get('/api/events/search?maxPrice=-1')
      .set('Authorization', `Bearer ${userToken}`);
    expect(negativeMaxPrice.status).toBe(400);

    const invertedPrices = await request(testApp)
      .get('/api/events/search?minPrice=100&maxPrice=50')
      .set('Authorization', `Bearer ${userToken}`);
    expect(invertedPrices.status).toBe(400);

    const badDate = await request(testApp)
      .get('/api/events/search?dateFrom=not-a-date')
      .set('Authorization', `Bearer ${userToken}`);
    expect(badDate.status).toBe(400);

    const invertedDates = await request(testApp)
      .get(
        '/api/events/search?dateFrom=2026-09-01T00:00:00.000Z&dateTo=2026-06-01T00:00:00.000Z',
      )
      .set('Authorization', `Bearer ${userToken}`);
    expect(invertedDates.status).toBe(400);
  });
});
