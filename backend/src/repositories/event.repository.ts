import { Event, Prisma, PrismaClient } from '@prisma/client';
import { ConflictError } from '../errors/AppError';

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

export type UpdateEventData = Partial<CreateEventData>;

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
  findById(id: number): Promise<Event | null>;
  findByEventCode(eventCode: string): Promise<Event | null>;
  create(data: CreateEventData): Promise<Event>;
  findUpcoming(now: Date): Promise<Event[]>;
  search(criteria: EventSearchCriteria): Promise<Event[]>;
  update(id: number, data: UpdateEventData): Promise<Event>;
  delete(id: number): Promise<void>;
  incrementSeats(id: number, seats: number): Promise<Event>;
  hasBookings(eventId: number): Promise<boolean>;
}

/**
 * Prisma-backed implementation of IEventRepository.
 */
export class PrismaEventRepository implements IEventRepository {
  constructor(private readonly db: PrismaClient) {}

  async findById(id: number): Promise<Event | null> {
    return this.db.event.findUnique({ where: { id } });
  }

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
    return this.db.event.findMany({
      where: this.buildSearchWhere(criteria),
      orderBy: { dateTime: 'asc' },
    });
  }

  async update(id: number, data: UpdateEventData): Promise<Event> {
    return this.db.event.update({
      where: { id },
      data,
    });
  }

  async delete(id: number): Promise<void> {
    try {
      await this.db.event.delete({ where: { id } });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2003') {
        throw new ConflictError('Cannot delete event that has existing bookings');
      }
      throw err;
    }
  }

  async incrementSeats(id: number, seats: number): Promise<Event> {
    return this.db.event.update({
      where: { id },
      data: { seatsAvailable: { increment: seats } },
    });
  }

  async hasBookings(eventId: number): Promise<boolean> {
    const existingBooking = await this.db.booking.findFirst({
      where: { eventId },
      select: { id: true },
    });
    return existingBooking !== null;
  }

  private buildSearchWhere(criteria: EventSearchCriteria): Prisma.EventWhereInput {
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

    const dateFilter: Prisma.DateTimeFilter = {
      ...(criteria.upcomingAfter ? { gt: criteria.upcomingAfter } : {}),
      ...(criteria.dateFrom ? { gte: criteria.dateFrom } : {}),
      ...(criteria.dateTo ? { lte: criteria.dateTo } : {}),
    };
    if (Object.keys(dateFilter).length > 0) {
      where.dateTime = dateFilter;
    }

    const priceFilter: Prisma.FloatFilter = {
      ...(criteria.minPrice !== undefined ? { gte: criteria.minPrice } : {}),
      ...(criteria.maxPrice !== undefined ? { lte: criteria.maxPrice } : {}),
    };
    if (Object.keys(priceFilter).length > 0) {
      where.ticketPrice = priceFilter;
    }

    return where;
  }
}
