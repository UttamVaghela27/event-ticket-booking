import { Event, Prisma, PrismaClient } from '@prisma/client';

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

export interface EventSearchCriteria {
  name?: string;
  venue?: string;
  category?: EventCategory;
  dateFrom?: Date;
  dateTo?: Date;
  minPrice?: number;
  maxPrice?: number;
  upcomingAfter?: Date;
}

/**
 * Persistence abstraction for events.
 */
export interface IEventRepository {
  findByEventCode(eventCode: string): Promise<Event | null>;
  create(data: CreateEventData): Promise<Event>;
  findUpcoming(now: Date): Promise<Event[]>;
  search(criteria: EventSearchCriteria): Promise<Event[]>;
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

  async search(criteria: EventSearchCriteria): Promise<Event[]> {
    const where: Prisma.EventWhereInput = {};

    if (criteria.name) {
      where.name = { contains: criteria.name };
    }
    if (criteria.venue) {
      where.venue = { contains: criteria.venue };
    }
    if (criteria.category) {
      where.category = criteria.category;
    }

    const dateFilter: Prisma.DateTimeFilter = {};
    if (criteria.upcomingAfter) {
      dateFilter.gt = criteria.upcomingAfter;
    }
    if (criteria.dateFrom) {
      dateFilter.gte = criteria.dateFrom;
    }
    if (criteria.dateTo) {
      dateFilter.lte = criteria.dateTo;
    }
    if (Object.keys(dateFilter).length > 0) {
      where.dateTime = dateFilter;
    }

    const priceFilter: Prisma.FloatFilter = {};
    if (criteria.minPrice !== undefined) {
      priceFilter.gte = criteria.minPrice;
    }
    if (criteria.maxPrice !== undefined) {
      priceFilter.lte = criteria.maxPrice;
    }
    if (Object.keys(priceFilter).length > 0) {
      where.ticketPrice = priceFilter;
    }

    return this.db.event.findMany({
      where,
      orderBy: { dateTime: 'asc' },
    });
  }
}
