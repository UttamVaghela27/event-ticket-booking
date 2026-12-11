import { Booking, PrismaClient } from '@prisma/client';
import { BadRequestError, ConflictError, NotFoundError } from '../errors/AppError';

export interface BookTicketsParams {
  userId: number;
  eventId: number;
  tickets: number;
  now: Date;
}

/**
 * Persistence abstraction for bookings and atomic ticket transactions.
 */
export interface IBookingRepository {
  bookTicketsAtomically(params: BookTicketsParams): Promise<Booking>;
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
        const event = await tx.event.findUnique({ where: { id: eventId } });
        if (!event) {
          throw new NotFoundError(`Event with id ${eventId} not found`);
        }
        if (event.dateTime <= now) {
          throw new BadRequestError('Cannot book tickets for a past or already started event');
        }
        throw new ConflictError('Not enough seats available');
      }

      const event = await tx.event.findUniqueOrThrow({ where: { id: eventId } });
      const totalPrice = Math.round(event.ticketPrice * tickets * 100) / 100;

      return tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          totalPrice,
          bookedAt: now,
          status: 'CONFIRMED',
        },
      });
    });
  }
}
