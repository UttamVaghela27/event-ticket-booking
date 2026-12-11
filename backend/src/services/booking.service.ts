import { Booking } from '@prisma/client';
import { ForbiddenError, NotFoundError } from '../errors/AppError';
import { BookingWithEvent, IBookingRepository } from '../repositories/booking.repository';
import { IClock, SystemClock } from '../utils/clock';

export interface BookTicketsInput {
  userId: number;
  eventId: number;
  tickets: number;
}

export interface CancelBookingInput {
  userId: number;
  bookingId: number;
}

export interface GetBookingByIdInput {
  userId: number;
  bookingId: number;
}

function sanitizeBooking<T extends Booking>(booking: T): T {
  return {
    ...booking,
    ticketToken: booking.status === 'CONFIRMED' ? booking.ticketToken : null,
  };
}

/**
 * Business logic for ticket bookings and cancellations.
 */
export class BookingService {
  constructor(
    private readonly bookingRepository: IBookingRepository,
    private readonly clock: IClock = new SystemClock(),
  ) {}

  /**
   * Atomically books tickets for an upcoming event using the current clock time.
   */
  async bookTickets(input: BookTicketsInput): Promise<Booking> {
    const booking = await this.bookingRepository.bookTicketsAtomically({
      ...input,
      now: this.clock.now(),
    });
    return sanitizeBooking(booking);
  }

  /**
   * Returns all bookings for a user ordered newest first with basic event info.
   */
  async getUserBookings(userId: number): Promise<BookingWithEvent[]> {
    const bookings = await this.bookingRepository.findByUserIdWithEvent(userId);
    return bookings.map(sanitizeBooking);
  }

  /**
   * Returns a single booking with event details, enforcing owner-only access.
   */
  async getBookingById({ userId, bookingId }: GetBookingByIdInput): Promise<BookingWithEvent> {
    const booking = await this.bookingRepository.findByIdWithEvent(bookingId);
    if (!booking) {
      throw new NotFoundError(`Booking with id ${bookingId} not found`);
    }
    if (booking.userId !== userId) {
      throw new ForbiddenError('You can only view your own bookings');
    }
    return sanitizeBooking(booking);
  }

  /**
   * Cancels a user's confirmed booking before the event starts and returns seats atomically.
   */
  async cancelBooking(input: CancelBookingInput): Promise<Booking> {
    const cancelled = await this.bookingRepository.cancelAtomically({
      ...input,
      now: this.clock.now(),
    });
    return sanitizeBooking(cancelled);
  }
}
