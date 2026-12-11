import { BadRequestError, ConflictError, NotFoundError } from '../../src/errors/AppError';
import { IBookingRepository } from '../../src/repositories/booking.repository';
import { BookingService } from '../../src/services/booking.service';
import { IClock } from '../../src/utils/clock';

const FIXED_NOW = new Date('2026-06-01T12:00:00.000Z');

function createMockBookingRepository(): jest.Mocked<IBookingRepository> {
  return {
    bookTicketsAtomically: jest.fn(),
  };
}

describe('BookingService - bookTickets', () => {
  let mockBookingRepository: jest.Mocked<IBookingRepository>;
  let fixedClock: IClock;
  let bookingService: BookingService;

  beforeEach(() => {
    mockBookingRepository = createMockBookingRepository();
    fixedClock = { now: () => FIXED_NOW };
    bookingService = new BookingService(mockBookingRepository, fixedClock);
  });

  it('should book tickets atomically using clock.now() and return CONFIRMED booking', async () => {
    const expectedBooking = {
      id: 1,
      userId: 10,
      eventId: 5,
      tickets: 2,
      totalPrice: 150,
      bookedAt: FIXED_NOW,
      status: 'CONFIRMED' as const,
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
