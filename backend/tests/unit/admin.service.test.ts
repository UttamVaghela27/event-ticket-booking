import { NotFoundError } from '../../src/errors/AppError';
import { IAdminRepository } from '../../src/repositories/admin.repository';
import { AdminService } from '../../src/services/admin.service';

describe('AdminService', () => {
  const createMockRepo = (): jest.Mocked<IAdminRepository> => ({
    getStats: jest.fn(),
    listUsers: jest.fn(),
    listBookings: jest.fn(),
    getUserDetail: jest.fn(),
    getEventAttendees: jest.fn(),
  });

  it('getStats returns aggregated dashboard metrics from repository', async () => {
    const repo = createMockRepo();
    const expectedStats = {
      totalUsers: 5,
      totalEvents: 3,
      totalBookings: 7,
      confirmedBookings: 5,
      cancelledBookings: 2,
      ticketsSold: 12,
      revenue: 640.5,
      checkedInCount: 3,
    };
    repo.getStats.mockResolvedValue(expectedStats);

    const service = new AdminService(repo);
    const result = await service.getStats();

    expect(repo.getStats).toHaveBeenCalledTimes(1);
    expect(result).toEqual(expectedStats);
  });

  it('listUsers forwards search/pagination params and returns repository payload', async () => {
    const repo = createMockRepo();
    const expectedPage = {
      data: [
        {
          id: 2,
          name: 'Alice',
          email: 'alice@example.com',
          role: 'USER' as const,
          createdAt: new Date('2026-06-01T10:00:00.000Z'),
          bookingsCount: 2,
          totalSpent: 150,
        },
      ],
      page: 1,
      limit: 10,
      total: 1,
      totalPages: 1,
    };
    repo.listUsers.mockResolvedValue(expectedPage);

    const service = new AdminService(repo);
    const result = await service.listUsers({ search: 'alice', page: 1, limit: 10 });

    expect(repo.listUsers).toHaveBeenCalledWith({ search: 'alice', page: 1, limit: 10 });
    expect(result).toEqual(expectedPage);
  });

  it('listBookings forwards combinable filters and pagination params', async () => {
    const repo = createMockRepo();
    const expected = {
      data: [],
      page: 2,
      limit: 5,
      total: 0,
      totalPages: 1,
    };
    repo.listBookings.mockResolvedValue(expected);

    const service = new AdminService(repo);
    const result = await service.listBookings({
      eventId: 3,
      userId: 9,
      status: 'CONFIRMED',
      page: 2,
      limit: 5,
    });

    expect(repo.listBookings).toHaveBeenCalledWith({
      eventId: 3,
      userId: 9,
      status: 'CONFIRMED',
      page: 2,
      limit: 5,
    });
    expect(result).toEqual(expected);
  });

  it('getUserDetail returns user with bookings and throws NotFoundError when missing', async () => {
    const repo = createMockRepo();
    const expectedDetail = {
      user: {
        id: 7,
        name: 'Alice',
        email: 'alice@example.com',
        role: 'USER' as const,
        createdAt: new Date('2026-06-01T10:00:00.000Z'),
        bookingsCount: 1,
        totalSpent: 100,
      },
      bookings: [],
    };
    repo.getUserDetail.mockResolvedValueOnce(expectedDetail).mockResolvedValueOnce(null);

    const service = new AdminService(repo);
    await expect(service.getUserDetail(7)).resolves.toEqual(expectedDetail);
    await expect(service.getUserDetail(999)).rejects.toThrow(NotFoundError);
  });

  it('getEventAttendees returns event attendees summary and throws NotFoundError when missing', async () => {
    const repo = createMockRepo();
    const expected = {
      event: {
        id: 1,
        eventCode: 'ATT-01',
        name: 'Concert',
        venue: 'Arena',
        category: 'concert',
        dateTime: new Date('2026-08-10T19:00:00.000Z'),
        ticketPrice: 50,
        seatsAvailable: 90,
      },
      summary: {
        totalBookings: 1,
        ticketsSold: 2,
        checkedIn: 1,
      },
      attendees: [],
    };
    repo.getEventAttendees.mockResolvedValueOnce(expected).mockResolvedValueOnce(null);

    const service = new AdminService(repo);
    await expect(service.getEventAttendees(1)).resolves.toEqual(expected);
    await expect(service.getEventAttendees(404)).rejects.toThrow(NotFoundError);
  });
});
