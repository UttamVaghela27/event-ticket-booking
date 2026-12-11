import { ConflictError, NotFoundError } from '../../src/errors/AppError';
import { IEventRepository } from '../../src/repositories/event.repository';
import { EventService } from '../../src/services/event.service';
import { IClock } from '../../src/utils/clock';

const FIXED_NOW = new Date('2026-06-01T12:00:00.000Z');

function createMockEventRepository(): jest.Mocked<IEventRepository> {
  return {
    findById: jest.fn(),
    findByEventCode: jest.fn(),
    create: jest.fn(),
    findUpcoming: jest.fn(),
    search: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    incrementSeats: jest.fn(),
    hasBookings: jest.fn(),
  };
}

describe('EventService', () => {
  let mockEventRepository: jest.Mocked<IEventRepository>;
  let fixedClock: IClock;
  let eventService: EventService;

  beforeEach(() => {
    mockEventRepository = createMockEventRepository();
    fixedClock = { now: () => FIXED_NOW };
    eventService = new EventService(mockEventRepository, fixedClock);
  });

  describe('createEvent', () => {
    const baseInput = {
      eventCode: 'EVT-001',
      name: 'Summer Rock Concert',
      venue: 'City Arena',
      category: 'concert' as const,
      dateTime: new Date('2026-07-15T19:00:00.000Z'),
      ticketPrice: 75.5,
      seatsAvailable: 200,
    };

    it('should create and return a new event when eventCode is unique', async () => {
      mockEventRepository.findByEventCode.mockResolvedValue(null);
      mockEventRepository.create.mockResolvedValue({ id: 1, ...baseInput });

      const created = await eventService.createEvent(baseInput);

      expect(mockEventRepository.findByEventCode).toHaveBeenCalledWith('EVT-001');
      expect(mockEventRepository.create).toHaveBeenCalledWith(baseInput);
      expect(created).toEqual({ id: 1, ...baseInput });
    });

    it('should throw ConflictError when eventCode already exists', async () => {
      mockEventRepository.findByEventCode.mockResolvedValue({ id: 9, ...baseInput });

      await expect(eventService.createEvent(baseInput)).rejects.toThrow(ConflictError);
      expect(mockEventRepository.create).not.toHaveBeenCalled();
    });
  });

  describe('listUpcomingEvents', () => {
    it('should query repository with deterministic clock.now() and return upcoming events', async () => {
      const upcoming = [
        {
          id: 2,
          eventCode: 'EVT-2',
          name: 'Future Concert',
          venue: 'Hall A',
          category: 'concert',
          dateTime: new Date('2026-06-10T18:00:00.000Z'),
          ticketPrice: 50,
          seatsAvailable: 100,
        },
      ];
      mockEventRepository.findUpcoming.mockResolvedValue(upcoming);

      const result = await eventService.listUpcomingEvents();

      expect(mockEventRepository.findUpcoming).toHaveBeenCalledWith(FIXED_NOW);
      expect(result).toEqual(upcoming);
    });
  });

  describe('searchEvents', () => {
    it('should enforce upcomingAfter using clock.now() when dateFrom is omitted', async () => {
      mockEventRepository.search.mockResolvedValue([]);

      await eventService.searchEvents({ name: 'rock', minPrice: 20 });

      expect(mockEventRepository.search).toHaveBeenCalledWith({
        name: 'rock',
        minPrice: 20,
        upcomingAfter: FIXED_NOW,
      });
    });

    it('should allow past events by omitting upcomingAfter when dateFrom is explicitly provided', async () => {
      const pastDate = new Date('2026-01-01T00:00:00.000Z');
      mockEventRepository.search.mockResolvedValue([]);

      await eventService.searchEvents({ dateFrom: pastDate, category: 'concert' });

      expect(mockEventRepository.search).toHaveBeenCalledWith({
        dateFrom: pastDate,
        category: 'concert',
        upcomingAfter: undefined,
      });
    });
  });

  describe('updateEvent', () => {
    const existingEvent = {
      id: 10,
      eventCode: 'EVT-010',
      name: 'Original Name',
      venue: 'Original Venue',
      category: 'concert',
      dateTime: new Date('2026-07-01T18:00:00.000Z'),
      ticketPrice: 50,
      seatsAvailable: 100,
    };

    it('should throw NotFoundError when event does not exist', async () => {
      mockEventRepository.findById.mockResolvedValue(null);

      await expect(eventService.updateEvent(999, { name: 'Updated' })).rejects.toThrow(
        NotFoundError,
      );
      expect(mockEventRepository.update).not.toHaveBeenCalled();
    });

    it('should throw ConflictError when updating eventCode to one used by another event', async () => {
      mockEventRepository.findById.mockResolvedValue(existingEvent);
      mockEventRepository.findByEventCode.mockResolvedValue({
        ...existingEvent,
        id: 11,
        eventCode: 'EVT-011',
      });

      await expect(
        eventService.updateEvent(10, { eventCode: 'EVT-011' }),
      ).rejects.toThrow(ConflictError);
      expect(mockEventRepository.update).not.toHaveBeenCalled();
    });

    it('should update event and allow keeping its own eventCode', async () => {
      mockEventRepository.findById.mockResolvedValue(existingEvent);
      mockEventRepository.findByEventCode.mockResolvedValue(existingEvent);
      const updated = { ...existingEvent, name: 'Updated Name', ticketPrice: 65 };
      mockEventRepository.update.mockResolvedValue(updated);

      const result = await eventService.updateEvent(10, {
        eventCode: 'EVT-010',
        name: 'Updated Name',
        ticketPrice: 65,
      });

      expect(mockEventRepository.update).toHaveBeenCalledWith(10, {
        eventCode: 'EVT-010',
        name: 'Updated Name',
        ticketPrice: 65,
      });
      expect(result).toEqual(updated);
    });
  });

  describe('deleteEvent', () => {
    it('should throw NotFoundError when deleting an unknown event', async () => {
      mockEventRepository.findById.mockResolvedValue(null);

      await expect(eventService.deleteEvent(999)).rejects.toThrow(NotFoundError);
      expect(mockEventRepository.delete).not.toHaveBeenCalled();
    });

    it('should delete event when it exists and has no bookings', async () => {
      mockEventRepository.findById.mockResolvedValue({
        id: 5,
        eventCode: 'EVT-5',
        name: 'Show',
        venue: 'Hall',
        category: 'theatre',
        dateTime: new Date('2026-07-01T18:00:00.000Z'),
        ticketPrice: 40,
        seatsAvailable: 60,
      });
      mockEventRepository.hasBookings.mockResolvedValue(false);
      mockEventRepository.delete.mockResolvedValue(undefined);

      await eventService.deleteEvent(5);

      expect(mockEventRepository.hasBookings).toHaveBeenCalledWith(5);
      expect(mockEventRepository.delete).toHaveBeenCalledWith(5);
    });

    it('should throw ConflictError when event has existing bookings', async () => {
      mockEventRepository.findById.mockResolvedValue({
        id: 5,
        eventCode: 'EVT-5',
        name: 'Show',
        venue: 'Hall',
        category: 'theatre',
        dateTime: new Date('2026-07-01T18:00:00.000Z'),
        ticketPrice: 40,
        seatsAvailable: 60,
      });
      mockEventRepository.hasBookings.mockResolvedValue(true);

      await expect(eventService.deleteEvent(5)).rejects.toThrow(ConflictError);
      expect(mockEventRepository.delete).not.toHaveBeenCalled();
    });
  });

  describe('addSeats', () => {
    it('should throw NotFoundError when adding seats to an unknown event', async () => {
      mockEventRepository.findById.mockResolvedValue(null);

      await expect(eventService.addSeats(999, 50)).rejects.toThrow(NotFoundError);
      expect(mockEventRepository.incrementSeats).not.toHaveBeenCalled();
    });

    it('should increment seatsAvailable and return updated event', async () => {
      const existing = {
        id: 5,
        eventCode: 'EVT-5',
        name: 'Show',
        venue: 'Hall',
        category: 'theatre',
        dateTime: new Date('2026-07-01T18:00:00.000Z'),
        ticketPrice: 40,
        seatsAvailable: 60,
      };
      const updated = { ...existing, seatsAvailable: 110 };

      mockEventRepository.findById.mockResolvedValue(existing);
      mockEventRepository.incrementSeats.mockResolvedValue(updated);

      const result = await eventService.addSeats(5, 50);

      expect(mockEventRepository.incrementSeats).toHaveBeenCalledWith(5, 50);
      expect(result).toEqual(updated);
    });
  });
});
