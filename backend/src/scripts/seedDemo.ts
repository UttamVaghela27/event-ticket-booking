import { randomUUID } from 'crypto';
import { BookingStatus, Event, PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';
import { prisma } from '../config/prisma';
import {
  CreateEventData,
  IEventRepository,
  PrismaEventRepository,
} from '../repositories/event.repository';
import { hashPassword } from '../utils/auth.utils';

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

interface DemoUserSeed {
  name: string;
  email: string;
  joinedOffsetDays: number;
  bookings: Array<{
    eventCode: string;
    tickets: number;
    status: BookingStatus;
    checkedIn: boolean;
    bookedOffsetHours: number;
  }>;
}

const DEMO_USERS: DemoUserSeed[] = [
  {
    name: 'Alex Rivera',
    email: 'alex@example.com',
    joinedOffsetDays: -14,
    bookings: [
      {
        eventCode: 'DEMO-CONC-01',
        tickets: 2,
        status: 'CONFIRMED',
        checkedIn: true,
        bookedOffsetHours: -48,
      },
      {
        eventCode: 'DEMO-CONF-02',
        tickets: 1,
        status: 'CANCELLED',
        checkedIn: false,
        bookedOffsetHours: -36,
      },
    ],
  },
  {
    name: 'Priya Sharma',
    email: 'priya@example.com',
    joinedOffsetDays: -10,
    bookings: [
      {
        eventCode: 'DEMO-THTR-04',
        tickets: 3,
        status: 'CONFIRMED',
        checkedIn: false,
        bookedOffsetHours: -24,
      },
      {
        eventCode: 'DEMO-CONC-05',
        tickets: 2,
        status: 'CONFIRMED',
        checkedIn: true,
        bookedOffsetHours: -18,
      },
    ],
  },
  {
    name: 'Marcus Chen',
    email: 'marcus@example.com',
    joinedOffsetDays: -6,
    bookings: [
      {
        eventCode: 'DEMO-CONF-06',
        tickets: 2,
        status: 'CONFIRMED',
        checkedIn: false,
        bookedOffsetHours: -12,
      },
      {
        eventCode: 'DEMO-PAST-08',
        tickets: 1,
        status: 'CONFIRMED',
        checkedIn: true,
        bookedOffsetHours: -200,
      },
    ],
  },
  {
    name: 'Elena Rostova',
    email: 'elena@example.com',
    joinedOffsetDays: -3,
    bookings: [
      {
        eventCode: 'DEMO-SPRT-07',
        tickets: 4,
        status: 'CONFIRMED',
        checkedIn: false,
        bookedOffsetHours: -6,
      },
      {
        eventCode: 'DEMO-CONC-01',
        tickets: 2,
        status: 'CANCELLED',
        checkedIn: false,
        bookedOffsetHours: -4,
      },
    ],
  },
];

/**
 * Idempotently seeds demo events, demo attendee users, and varied bookings (confirmed,
 * checked-in, and cancelled) for local demos and screenshots.
 */
export async function seedDemo(
  eventRepository: IEventRepository,
  now: Date = new Date(),
  db: PrismaClient = prisma,
): Promise<Event[]> {
  const demoEvents = buildDemoEvents(now);
  const seededEvents: Event[] = [];
  const eventsByCode = new Map<string, Event>();

  for (const eventData of demoEvents) {
    const existing = await eventRepository.findByEventCode(eventData.eventCode);
    const eventRecord = existing ?? (await eventRepository.create(eventData));
    seededEvents.push(eventRecord);
    eventsByCode.set(eventRecord.eventCode, eventRecord);
  }

  const demoPasswordHash = await hashPassword('DemoUser@123');

  for (const demoUser of DEMO_USERS) {
    let user = await db.user.findUnique({ where: { email: demoUser.email } });
    if (!user) {
      user = await db.user.create({
        data: {
          name: demoUser.name,
          email: demoUser.email,
          passwordHash: demoPasswordHash,
          role: 'USER',
          createdAt: addDays(now, demoUser.joinedOffsetDays),
        },
      });
    }

    const existingBookingCount = await db.booking.count({ where: { userId: user.id } });
    if (existingBookingCount > 0) {
      continue;
    }

    for (const bookingSeed of demoUser.bookings) {
      const targetEvent = eventsByCode.get(bookingSeed.eventCode);
      if (!targetEvent) {
        continue;
      }

      const bookedAt = new Date(now.getTime() + bookingSeed.bookedOffsetHours * 3600 * 1000);
      const checkedInAt =
        bookingSeed.status === 'CONFIRMED' && bookingSeed.checkedIn
          ? new Date(bookedAt.getTime() + 3600 * 1000)
          : null;

      await db.booking.create({
        data: {
          userId: user.id,
          eventId: targetEvent.id,
          tickets: bookingSeed.tickets,
          totalPrice: Number((targetEvent.ticketPrice * bookingSeed.tickets).toFixed(2)),
          bookedAt,
          status: bookingSeed.status,
          ticketToken: randomUUID(),
          checkedInAt,
        },
      });
    }
  }

  return seededEvents;
}

if (require.main === module) {
  dotenv.config();
  const eventRepository = new PrismaEventRepository(prisma);

  seedDemo(eventRepository)
    .then((events) => {
      console.log(`Seeded ${events.length} demo events, demo users, and sample bookings.`);
    })
    .catch((err: unknown) => {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`Failed to seed demo data: ${message}`);
      process.exitCode = 1;
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
