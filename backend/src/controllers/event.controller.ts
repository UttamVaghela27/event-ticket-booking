import { Request, Response } from 'express';
import { EventService } from '../services/event.service';
import { createEventSchema } from '../validators/event.validator';

/**
 * HTTP controller for event endpoints.
 */
export class EventController {
  constructor(private readonly eventService: EventService) {}

  /**
   * Handles POST /api/events (ADMIN only).
   */
  create = async (req: Request, res: Response): Promise<void> => {
    const data = createEventSchema.parse(req.body);
    const created = await this.eventService.createEvent({
      ...data,
      dateTime: new Date(data.dateTime),
    });

    res.status(201).json(created);
  };
}
