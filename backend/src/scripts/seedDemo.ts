import { Event } from '@prisma/client';
import dotenv from 'dotenv';
import { prisma } from '../config/prisma';
import {
  CreateEventData,
  IEventRepository,
  PrismaEventRepository,
} from '../repositories/event.repository';

function addDays(base: Date, days: number): Date {
  const result = new Date(base);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

function buildDemoEvents(now: Date): CreateEventData[] {
  return [
    {
      eventCode: 'DEMO-CONC-01',
      name: 'Midnight Synthwave Live',
      venue: 'Skyline Amphitheatre',
      category: 'concert',
      dateTime: addDays(now, 7),
      ticketPrice: 59.99,
      seatsAvailable: 120,
    },
    {
      eventCode: 'DEMO-CONF-02',
      name: 'Cloud & TypeScript Summit',
      venue: 'Metro Convention Center',
      category: 'conference',
      dateTime: addDays(now, 14),
      ticketPrice: 149.0,
      seatsAvailable: 250,
    },
    {
      eventCode: 'DEMO-SPRT-03',
      name: 'Championship Derby Finals',
      venue: 'National Arena',
      category: 'sports',
      dateTime: addDays(now, 21),
      ticketPrice: 85.0,
      seatsAvailable: 0, // Sold-out showcase for UI screenshots
    },
    {
      eventCode: 'DEMO-THTR-04',
      name: 'The Glass Orchestra',
      venue: 'Royal Lyric Theatre',
      category: 'theatre',
      dateTime: addDays(now, 30),
      ticketPrice: 72.5,
      seatsAvailable: 45,
    },
    {
      eventCode: 'DEMO-CONC-05',
      name: 'Neon Pulse Electronic Night',
      venue: 'Warehouse District Stage',
      category: 'concert',
      dateTime: addDays(now, 10),
      ticketPrice: 44.0,
      seatsAvailable: 85,
    },
    {
      eventCode: 'DEMO-CONF-06',
      name: 'AI & Systems Engineering Forum',
      venue: 'Civic Innovation Hall',
      category: 'conference',
      dateTime: addDays(now, 18),
      ticketPrice: 199.0,
      seatsAvailable: 160,
    },
    {
      eventCode: 'DEMO-SPRT-07',
      name: 'Grand Prix Night Clash',
      venue: 'Apex Indoor Arena',
      category: 'sports',
      dateTime: addDays(now, 25),
      ticketPrice: 110.0,
      seatsAvailable: 18,
    },
    {
      eventCode: 'DEMO-PAST-08',
      name: 'Spring Acoustic Showcase',
      venue: 'Harbor Stage',
      category: 'concert',
      dateTime: addDays(now, -7),
      ticketPrice: 35.0,
      seatsAvailable: 20,
    },
  ];
}

/**
 * Idempotently seeds demo upcoming events and one past event for local demos and screenshots.
 */
export async function seedDemo(
  eventRepository: IEventRepository,
  now: Date = new Date(),
): Promise<Event[]> {
  const demoEvents = buildDemoEvents(now);
  const seeded: Event[] = [];

  for (const eventData of demoEvents) {
    const existing = await eventRepository.findByEventCode(eventData.eventCode);
    if (existing) {
      seeded.push(existing);
    } else {
      seeded.push(await eventRepository.create(eventData));
    }
  }

  return seeded;
}

if (require.main === module) {
  dotenv.config();
  const eventRepository = new PrismaEventRepository(prisma);

  seedDemo(eventRepository)
    .then((events) => {
      console.log(`Seeded ${events.length} demo events.`);
    })
    .catch((err: unknown) => {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`Failed to seed demo events: ${message}`);
      process.exitCode = 1;
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
