import { IAdminRepository } from '../../src/repositories/admin.repository';
import { AdminService } from '../../src/services/admin.service';

describe('AdminService', () => {
  const createMockRepo = (): jest.Mocked<IAdminRepository> => ({
    getStats: jest.fn(),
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
});
