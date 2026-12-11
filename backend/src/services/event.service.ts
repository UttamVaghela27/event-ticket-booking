import { Event } from '@prisma/client';
import { ConflictError, NotFoundError } from '../errors/AppError';
import {
  CreateEventData,
  EventCategory,
  IEventRepository,
  UpdateEventData,
} from '../repositories/event.repository';
import { IClock, SystemClock } from '../utils/clock';

export interface SearchEventsInput {
  name?: string;
  venue?: string;
  category?: EventCategory;
  dateFrom?: Date;
  dateTo?: Date;
  minPrice?: number;
  maxPrice?: number;
}

/**
 * Business logic for event management and queries.
 */
export class EventService {
  constructor(
    private readonly eventRepository: IEventRepository,
    private readonly clock: IClock = new SystemClock(),
  ) {}

  /**
   * Creates a new event after ensuring eventCode uniqueness.
   */
  async createEvent(input: CreateEventData): Promise<Event> {
    const existing = await this.eventRepository.findByEventCode(input.eventCode);
    if (existing) {
      throw new ConflictError(`Event with eventCode "${input.eventCode}" already exists`);
    }

    return this.eventRepository.create(input);
  }

  /**
   * Lists events strictly after the current clock time, sorted chronologically.
   */
  async listUpcomingEvents(): Promise<Event[]> {
    return this.eventRepository.findUpcoming(this.clock.now());
  }

  /**
   * Searches events by optional filters; restricts to upcoming events unless dateFrom is provided.
   */
  async searchEvents(input: SearchEventsInput): Promise<Event[]> {
    return this.eventRepository.search({
      ...input,
      upcomingAfter: input.dateFrom ? undefined : this.clock.now(),
    });
  }

  /**
   * Updates an existing event, preventing eventCode collisions with other events.
   */
  async updateEvent(id: number, input: UpdateEventData): Promise<Event> {
    await this.ensureEventExists(id);

    if (input.eventCode) {
      const existingByCode = await this.eventRepository.findByEventCode(input.eventCode);
      if (existingByCode && existingByCode.id !== id) {
        throw new ConflictError(`Event with eventCode "${input.eventCode}" already exists`);
      }
    }

    return this.eventRepository.update(id, input);
  }

  /**
   * Deletes an event after verifying it exists.
   */
  async deleteEvent(id: number): Promise<void> {
    await this.ensureEventExists(id);
    await this.eventRepository.delete(id);
  }

  /**
   * Increases available seats on an event by a positive whole number.
   */
  async addSeats(id: number, seats: number): Promise<Event> {
    await this.ensureEventExists(id);
    return this.eventRepository.incrementSeats(id, seats);
  }

  private async ensureEventExists(id: number): Promise<Event> {
    const existing = await this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Event with id ${id} not found`);
    }
    return existing;
  }
}
