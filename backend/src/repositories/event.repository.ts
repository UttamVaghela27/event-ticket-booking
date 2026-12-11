import { Event, PrismaClient } from '@prisma/client';

export const EVENT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre'] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export interface CreateEventData {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: Date;
  ticketPrice: number;
  seatsAvailable: number;
}

/**
 * Persistence abstraction for events.
 */
export interface IEventRepository {
  findByEventCode(eventCode: string): Promise<Event | null>;
  create(data: CreateEventData): Promise<Event>;
  findUpcoming(now: Date): Promise<Event[]>;
}

/**
 * Prisma-backed implementation of IEventRepository.
 */
export class PrismaEventRepository implements IEventRepository {
  constructor(private readonly db: PrismaClient) {}

  async findByEventCode(eventCode: string): Promise<Event | null> {
    return this.db.event.findUnique({ where: { eventCode } });
  }

  async create(data: CreateEventData): Promise<Event> {
    return this.db.event.create({ data });
  }

  async findUpcoming(now: Date): Promise<Event[]> {
    return this.db.event.findMany({
      where: { dateTime: { gt: now } },
      orderBy: { dateTime: 'asc' },
    });
  }
}
