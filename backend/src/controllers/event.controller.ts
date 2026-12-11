import { Request, Response } from 'express';
import { EventService } from '../services/event.service';
import {
  addSeatsSchema,
  createEventSchema,
  eventIdParamSchema,
  searchEventsQuerySchema,
  updateEventSchema,
} from '../validators/event.validator';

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

  /**
   * Handles GET /api/events for authenticated users.
   */
  listUpcoming = async (_req: Request, res: Response): Promise<void> => {
    const events = await this.eventService.listUpcomingEvents();
    res.status(200).json(events);
  };

  /**
   * Handles GET /api/events/search for authenticated users.
   */
  search = async (req: Request, res: Response): Promise<void> => {
    const query = searchEventsQuerySchema.parse(req.query);
    const events = await this.eventService.searchEvents({
      name: query.name,
      venue: query.venue,
      category: query.category,
      dateFrom: query.dateFrom ? new Date(query.dateFrom) : undefined,
      dateTo: query.dateTo ? new Date(query.dateTo) : undefined,
      minPrice: query.minPrice,
      maxPrice: query.maxPrice,
    });

    res.status(200).json(events);
  };

  /**
   * Handles PUT /api/events/:id (ADMIN only).
   */
  update = async (req: Request, res: Response): Promise<void> => {
    const id = this.parseEventId(req.params);
    const data = updateEventSchema.parse(req.body);

    const updated = await this.eventService.updateEvent(id, {
      ...data,
      dateTime: data.dateTime ? new Date(data.dateTime) : undefined,
    });

    res.status(200).json(updated);
  };

  /**
   * Handles DELETE /api/events/:id (ADMIN only).
   */
  remove = async (req: Request, res: Response): Promise<void> => {
    const id = this.parseEventId(req.params);
    await this.eventService.deleteEvent(id);
    res.status(204).send();
  };

  /**
   * Handles POST /api/events/:id/add-seats (ADMIN only).
   */
  addSeats = async (req: Request, res: Response): Promise<void> => {
    const id = this.parseEventId(req.params);
    const { seats } = addSeatsSchema.parse(req.body);

    const updated = await this.eventService.addSeats(id, seats);
    res.status(200).json(updated);
  };

  private parseEventId(params: Request['params']): number {
    return eventIdParamSchema.parse(params).id;
  }
}
