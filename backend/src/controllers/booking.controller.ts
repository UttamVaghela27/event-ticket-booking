import { Request, Response } from 'express';
import { BookingService } from '../services/booking.service';
import { bookTicketsSchema } from '../validators/booking.validator';
import { eventIdParamSchema } from '../validators/event.validator';

/**
 * HTTP controller for booking endpoints.
 */
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  /**
   * Handles POST /api/events/:id/book for authenticated users.
   */
  book = async (req: Request, res: Response): Promise<void> => {
    const { id: eventId } = eventIdParamSchema.parse(req.params);
    const { tickets } = bookTicketsSchema.parse(req.body);

    const booking = await this.bookingService.bookTickets({
      userId: req.user!.userId,
      eventId,
      tickets,
    });

    res.status(201).json(booking);
  };
}
