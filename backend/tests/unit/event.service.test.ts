import { ConflictError } from '../../src/errors/AppError';
import { IEventRepository } from '../../src/repositories/event.repository';
import { EventService } from '../../src/services/event.service';
import { IClock } from '../../src/utils/clock';

describe('EventService - createEvent', () => {
  let mockEventRepository: jest.Mocked<IEventRepository>;
  let fixedClock: IClock;
  let eventService: EventService;

  beforeEach(() => {
    mockEventRepository = {
      findByEventCode: jest.fn(),
      create: jest.fn(),
      findUpcoming: jest.fn(),
    };
    fixedClock = {
      now: () => new Date('2026-06-01T12:00:00.000Z'),
    };
    eventService = new EventService(mockEventRepository, fixedClock);
  });

  it('should create and return a new event when eventCode is unique', async () => {
    const input = {
      eventCode: 'EVT-001',
      name: 'Summer Rock Concert',
      venue: 'City Arena',
      category: 'concert' as const,
      dateTime: new Date('2026-07-15T19:00:00.000Z'),
      ticketPrice: 75.5,
      seatsAvailable: 200,
    };

    mockEventRepository.findByEventCode.mockResolvedValue(null);
    mockEventRepository.create.mockResolvedValue({ id: 1, ...input });

    const created = await eventService.createEvent(input);

    expect(mockEventRepository.findByEventCode).toHaveBeenCalledWith('EVT-001');
    expect(mockEventRepository.create).toHaveBeenCalledWith(input);
    expect(created).toEqual({ id: 1, ...input });
  });

  it('should throw ConflictError when eventCode already exists', async () => {
    const input = {
      eventCode: 'EVT-001',
      name: 'Summer Rock Concert',
      venue: 'City Arena',
      category: 'concert' as const,
      dateTime: new Date('2026-07-15T19:00:00.000Z'),
      ticketPrice: 75.5,
      seatsAvailable: 200,
    };

    mockEventRepository.findByEventCode.mockResolvedValue({ id: 9, ...input });

    await expect(eventService.createEvent(input)).rejects.toThrow(ConflictError);
    expect(mockEventRepository.create).not.toHaveBeenCalled();
  });
});

describe('EventService - listUpcomingEvents', () => {
  it('should query repository with deterministic clock.now() and return upcoming events', async () => {
    const fixedNow = new Date('2026-06-01T12:00:00.000Z');
    const mockEventRepository: jest.Mocked<IEventRepository> = {
      findByEventCode: jest.fn(),
      create: jest.fn(),
      findUpcoming: jest.fn(),
    };
    const fixedClock: IClock = { now: () => fixedNow };
    const eventService = new EventService(mockEventRepository, fixedClock);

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

    expect(mockEventRepository.findUpcoming).toHaveBeenCalledWith(fixedNow);
    expect(result).toEqual(upcoming);
  });
});
