import { randomUUID } from 'crypto';
import { Booking, Prisma, PrismaClient } from '@prisma/client';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from '../errors/AppError';

export interface BookTicketsParams {
  userId: number;
  eventId: number;
  tickets: number;
  now: Date;
}

export interface CancelBookingParams {
  userId: number;
  bookingId: number;
  now: Date;
}

export interface BookingEventSummary {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: Date;
}

export type BookingWithEvent = Booking & {
  event: BookingEventSummary;
};

const BOOKING_EVENT_SELECT = {
  eventCode: true,
  name: true,
  venue: true,
  category: true,
  dateTime: true,
} as const;

/**
 * Persistence abstraction for bookings and atomic ticket transactions.
 */
export interface IBookingRepository {
  bookTicketsAtomically(params: BookTicketsParams): Promise<Booking>;
  findByUserIdWithEvent(userId: number): Promise<BookingWithEvent[]>;
  findByIdWithEvent(bookingId: number): Promise<BookingWithEvent | null>;
  cancelAtomically(params: CancelBookingParams): Promise<Booking>;
}

/**
 * Prisma-backed implementation of IBookingRepository.
 */
export class PrismaBookingRepository implements IBookingRepository {
  constructor(private readonly db: PrismaClient) {}

  async bookTicketsAtomically({ userId, eventId, tickets, now }: BookTicketsParams): Promise<Booking> {
    return this.db.$transaction(async (tx) => {
      // Run conditional decrement first so SQLite acquires a write lock immediately
      // and concurrent transactions cannot deadlock or oversell seats.
      const updated = await tx.event.updateMany({
        where: {
          id: eventId,
          dateTime: { gt: now },
          seatsAvailable: { gte: tickets },
        },
        data: {
          seatsAvailable: { decrement: tickets },
        },
      });

      if (updated.count === 0) {
        await this.throwBookingFailureReason(tx, eventId, now);
      }

      await this.ensureUserExists(tx, userId);

      const event = await tx.event.findUniqueOrThrow({ where: { id: eventId } });
      return tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          totalPrice: this.calculateTotalPrice(event.ticketPrice, tickets),
          bookedAt: now,
          status: 'CONFIRMED',
          ticketToken: randomUUID(),
        },
      });
    });
  }

  async findByUserIdWithEvent(userId: number): Promise<BookingWithEvent[]> {
    return this.db.booking.findMany({
      where: { userId },
      orderBy: [{ bookedAt: 'desc' }, { id: 'desc' }],
      include: {
        event: {
          select: BOOKING_EVENT_SELECT,
        },
      },
    });
  }

  async findByIdWithEvent(bookingId: number): Promise<BookingWithEvent | null> {
    return this.db.booking.findUnique({
      where: { id: bookingId },
      include: {
        event: {
          select: BOOKING_EVENT_SELECT,
        },
      },
    });
  }

  async cancelAtomically({ userId, bookingId, now }: CancelBookingParams): Promise<Booking> {
    return this.db.$transaction(async (tx) => {
      // Conditional update first prevents concurrent cancel requests from double-returning seats.
      const updated = await tx.booking.updateMany({
        where: {
          id: bookingId,
          userId,
          status: 'CONFIRMED',
        },
        data: {
          status: 'CANCELLED',
        },
      });

      if (updated.count === 0) {
        await this.throwCancelFailureReason(tx, bookingId, userId);
      }

      const booking = await tx.booking.findUniqueOrThrow({
        where: { id: bookingId },
        include: { event: true },
      });

      if (booking.event.dateTime <= now) {
        throw new BadRequestError('Cannot cancel booking after the event has started');
      }

      await tx.event.update({
        where: { id: booking.eventId },
        data: { seatsAvailable: { increment: booking.tickets } },
      });

      return tx.booking.findUniqueOrThrow({ where: { id: bookingId } });
    });
  }

  private async ensureUserExists(tx: Prisma.TransactionClient, userId: number): Promise<void> {
    const user = await tx.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedError('Authenticated user no longer exists');
    }
  }

  private async throwBookingFailureReason(
    tx: Prisma.TransactionClient,
    eventId: number,
    now: Date,
  ): Promise<never> {
    const event = await tx.event.findUnique({ where: { id: eventId } });
    if (!event) {
      throw new NotFoundError(`Event with id ${eventId} not found`);
    }
    if (event.dateTime <= now) {
      throw new BadRequestError('Cannot book tickets for a past or already started event');
    }
    throw new ConflictError('Not enough seats available');
  }

  private async throwCancelFailureReason(
    tx: Prisma.TransactionClient,
    bookingId: number,
    userId: number,
  ): Promise<never> {
    const existing = await tx.booking.findUnique({ where: { id: bookingId } });
    if (!existing) {
      throw new NotFoundError(`Booking with id ${bookingId} not found`);
    }
    if (existing.userId !== userId) {
      throw new ForbiddenError('You can only cancel your own bookings');
    }
    throw new ConflictError('booking already cancelled');
  }

  private calculateTotalPrice(ticketPrice: number, tickets: number): number {
    return Math.round(ticketPrice * tickets * 100) / 100;
  }
}
