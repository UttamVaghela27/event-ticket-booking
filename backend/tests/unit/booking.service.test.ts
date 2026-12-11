import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../src/errors/AppError';
import { IBookingRepository } from '../../src/repositories/booking.repository';
import { BookingService } from '../../src/services/booking.service';
import { IClock } from '../../src/utils/clock';

const FIXED_NOW = new Date('2026-06-01T12:00:00.000Z');

function createMockBookingRepository(): jest.Mocked<IBookingRepository> {
  return {
    bookTicketsAtomically: jest.fn(),
    findByUserIdWithEvent: jest.fn(),
    findByIdWithEvent: jest.fn(),
    cancelAtomically: jest.fn(),
  };
}

describe('BookingService', () => {
  let mockBookingRepository: jest.Mocked<IBookingRepository>;
  let fixedClock: IClock;
  let bookingService: BookingService;

  beforeEach(() => {
    mockBookingRepository = createMockBookingRepository();
    fixedClock = { now: () => FIXED_NOW };
    bookingService = new BookingService(mockBookingRepository, fixedClock);
  });

  describe('bookTickets', () => {
    it('should book tickets atomically using clock.now() and return CONFIRMED booking', async () => {
      const expectedBooking = {
        id: 1,
        userId: 10,
        eventId: 5,
        tickets: 2,
        totalPrice: 150,
        bookedAt: FIXED_NOW,
        status: 'CONFIRMED' as const,
        ticketToken: 'token-uuid-1',
        checkedInAt: null,
      };
      mockBookingRepository.bookTicketsAtomically.mockResolvedValue(expectedBooking);

      const result = await bookingService.bookTickets({
        userId: 10,
        eventId: 5,
        tickets: 2,
      });

      expect(mockBookingRepository.bookTicketsAtomically).toHaveBeenCalledWith({
        userId: 10,
        eventId: 5,
        tickets: 2,
        now: FIXED_NOW,
      });
      expect(result).toEqual(expectedBooking);
    });

    it('should propagate NotFoundError, BadRequestError, and ConflictError from repository', async () => {
      mockBookingRepository.bookTicketsAtomically.mockRejectedValueOnce(
        new NotFoundError('Event not found'),
      );
      await expect(
        bookingService.bookTickets({ userId: 1, eventId: 999, tickets: 1 }),
      ).rejects.toThrow(NotFoundError);

      mockBookingRepository.bookTicketsAtomically.mockRejectedValueOnce(
        new BadRequestError('Cannot book a past event'),
      );
      await expect(
        bookingService.bookTickets({ userId: 1, eventId: 2, tickets: 1 }),
      ).rejects.toThrow(BadRequestError);

      mockBookingRepository.bookTicketsAtomically.mockRejectedValueOnce(
        new ConflictError('Not enough seats available'),
      );
      await expect(
        bookingService.bookTickets({ userId: 1, eventId: 2, tickets: 5 }),
      ).rejects.toThrow(ConflictError);
    });
  });

  describe('getUserBookings', () => {
    it('should fetch bookings with event info and omit ticketToken for cancelled bookings', async () => {
      const bookings = [
        {
          id: 2,
          userId: 10,
          eventId: 5,
          tickets: 1,
          totalPrice: 50,
          bookedAt: FIXED_NOW,
          status: 'CONFIRMED' as const,
          ticketToken: 'token-uuid-2',
          checkedInAt: null,
          event: {
            eventCode: 'EVT-5',
            name: 'Show',
            venue: 'Grand Hall',
            category: 'concert',
            dateTime: new Date('2026-07-01T18:00:00.000Z'),
          },
        },
        {
          id: 3,
          userId: 10,
          eventId: 6,
          tickets: 2,
          totalPrice: 80,
          bookedAt: FIXED_NOW,
          status: 'CANCELLED' as const,
          ticketToken: 'token-uuid-3',
          checkedInAt: null,
          event: {
            eventCode: 'EVT-6',
            name: 'Cancelled Show',
            venue: 'Hall B',
            category: 'theatre',
            dateTime: new Date('2026-07-02T18:00:00.000Z'),
          },
        },
      ];
      mockBookingRepository.findByUserIdWithEvent.mockResolvedValue(bookings);

      const result = await bookingService.getUserBookings(10);

      expect(mockBookingRepository.findByUserIdWithEvent).toHaveBeenCalledWith(10);
      expect(result[0].ticketToken).toBe('token-uuid-2');
      expect(result[1].ticketToken).toBeNull();
    });
  });

  describe('getBookingById', () => {
    it('should return booking for owner and throw NotFoundError or ForbiddenError otherwise', async () => {
      const booking = {
        id: 4,
        userId: 10,
        eventId: 5,
        tickets: 2,
        totalPrice: 100,
        bookedAt: FIXED_NOW,
        status: 'CONFIRMED' as const,
        ticketToken: 'token-uuid-4',
        checkedInAt: null,
        event: {
          eventCode: 'EVT-5',
          name: 'Show',
          venue: 'Grand Hall',
          category: 'concert',
          dateTime: new Date('2026-07-01T18:00:00.000Z'),
        },
      };

      mockBookingRepository.findByIdWithEvent.mockResolvedValueOnce(null);
      await expect(bookingService.getBookingById({ userId: 10, bookingId: 99 })).rejects.toThrow(
        NotFoundError,
      );

      mockBookingRepository.findByIdWithEvent.mockResolvedValueOnce(booking);
      await expect(bookingService.getBookingById({ userId: 999, bookingId: 4 })).rejects.toThrow(
        ForbiddenError,
      );

      mockBookingRepository.findByIdWithEvent.mockResolvedValueOnce(booking);
      const found = await bookingService.getBookingById({ userId: 10, bookingId: 4 });
      expect(found.ticketToken).toBe('token-uuid-4');
    });
  });

  describe('cancelBooking', () => {
    it('should cancel booking atomically using clock.now() and hide ticketToken', async () => {
      const cancelledBooking = {
        id: 4,
        userId: 10,
        eventId: 5,
        tickets: 2,
        totalPrice: 100,
        bookedAt: FIXED_NOW,
        status: 'CANCELLED' as const,
        ticketToken: 'token-uuid-4',
        checkedInAt: null,
      };
      mockBookingRepository.cancelAtomically.mockResolvedValue(cancelledBooking);

      const result = await bookingService.cancelBooking({ userId: 10, bookingId: 4 });

      expect(mockBookingRepository.cancelAtomically).toHaveBeenCalledWith({
        userId: 10,
        bookingId: 4,
        now: FIXED_NOW,
      });
      expect(result.status).toBe('CANCELLED');
      expect(result.ticketToken).toBeNull();
    });

    it('should propagate ForbiddenError, NotFoundError, BadRequestError, and ConflictError', async () => {
      mockBookingRepository.cancelAtomically.mockRejectedValueOnce(new ForbiddenError('Forbidden'));
      await expect(bookingService.cancelBooking({ userId: 2, bookingId: 4 })).rejects.toThrow(
        ForbiddenError,
      );

      mockBookingRepository.cancelAtomically.mockRejectedValueOnce(new NotFoundError('Not found'));
      await expect(bookingService.cancelBooking({ userId: 10, bookingId: 99 })).rejects.toThrow(
        NotFoundError,
      );

      mockBookingRepository.cancelAtomically.mockRejectedValueOnce(
        new BadRequestError('Event started'),
      );
      await expect(bookingService.cancelBooking({ userId: 10, bookingId: 4 })).rejects.toThrow(
        BadRequestError,
      );

      mockBookingRepository.cancelAtomically.mockRejectedValueOnce(
        new ConflictError('booking already cancelled'),
      );
      await expect(bookingService.cancelBooking({ userId: 10, bookingId: 4 })).rejects.toThrow(
        ConflictError,
      );
    });
  });
});
