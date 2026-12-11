import { Booking } from '@prisma/client';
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
    return this.bookingRepository.bookTicketsAtomically({
      ...input,
      now: this.clock.now(),
    });
  }

  /**
   * Returns all bookings for a user ordered newest first with basic event info.
   */
  async getUserBookings(userId: number): Promise<BookingWithEvent[]> {
    return this.bookingRepository.findByUserIdWithEvent(userId);
  }

  /**
   * Cancels a user's confirmed booking before the event starts and returns seats atomically.
   */
  async cancelBooking(input: CancelBookingInput): Promise<Booking> {
    return this.bookingRepository.cancelAtomically({
      ...input,
      now: this.clock.now(),
    });
  }
}
