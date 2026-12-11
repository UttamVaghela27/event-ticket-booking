import { Request, Response } from 'express';
import { ForbiddenError, UnauthorizedError } from '../errors/AppError';
import { BookingService } from '../services/booking.service';
import { bookingIdParamSchema, bookTicketsSchema } from '../validators/booking.validator';
import { eventIdParamSchema } from '../validators/event.validator';

/**
 * HTTP controller for booking endpoints.
 */
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  /**
   * Handles POST /api/events/:id/book for non-admin authenticated users.
   */
  book = async (req: Request, res: Response): Promise<void> => {
    const userId = this.getAuthenticatedUserId(req);
    if (req.user?.role === 'ADMIN') {
      throw new ForbiddenError('Admin accounts cannot book tickets');
    }

    const { id: eventId } = eventIdParamSchema.parse(req.params);
    const { tickets } = bookTicketsSchema.parse(req.body);

    const booking = await this.bookingService.bookTickets({
      userId,
      eventId,
      tickets,
    });

    res.status(201).json(booking);
  };

  /**
   * Handles GET /api/bookings/me for authenticated users.
   */
  getMyBookings = async (req: Request, res: Response): Promise<void> => {
    const userId = this.getAuthenticatedUserId(req);
    const bookings = await this.bookingService.getUserBookings(userId);
    res.status(200).json(bookings);
  };

  /**
   * Handles GET /api/bookings/:id for the booking owner.
   */
  getById = async (req: Request, res: Response): Promise<void> => {
    const userId = this.getAuthenticatedUserId(req);
    const { id: bookingId } = bookingIdParamSchema.parse(req.params);

    const booking = await this.bookingService.getBookingById({ userId, bookingId });
    res.status(200).json(booking);
  };

  /**
   * Handles POST /api/bookings/:id/cancel for the booking owner.
   */
  cancel = async (req: Request, res: Response): Promise<void> => {
    const userId = this.getAuthenticatedUserId(req);
    const { id: bookingId } = bookingIdParamSchema.parse(req.params);

    const cancelled = await this.bookingService.cancelBooking({ userId, bookingId });
    res.status(200).json(cancelled);
  };

  private getAuthenticatedUserId(req: Request): number {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }
    return req.user.userId;
  }
}
