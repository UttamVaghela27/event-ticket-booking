import { Event } from '@prisma/client';
import { ConflictError } from '../errors/AppError';
import { CreateEventData, IEventRepository } from '../repositories/event.repository';
import { IClock, SystemClock } from '../utils/clock';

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
}
