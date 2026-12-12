import { PrismaClient } from '@prisma/client';

export interface AdminDashboardStats {
  totalUsers: number;
  totalEvents: number;
  totalBookings: number;
  confirmedBookings: number;
  cancelledBookings: number;
  ticketsSold: number;
  revenue: number;
  checkedInCount: number;
}

export interface IAdminRepository {
  getStats(): Promise<AdminDashboardStats>;
}

function roundCurrency(amount: number): number {
  return Number(amount.toFixed(2));
}

/**
 * Prisma-backed repository for administrative reporting queries.
 */
export class PrismaAdminRepository implements IAdminRepository {
  constructor(private readonly db: PrismaClient) {}

  async getStats(): Promise<AdminDashboardStats> {
    const [totalUsers, totalEvents, groupedByStatus, checkedInCount] = await Promise.all([
      this.db.user.count({ where: { role: 'USER' } }),
      this.db.event.count(),
      this.db.booking.groupBy({
        by: ['status'],
        _count: { _all: true },
        _sum: { tickets: true, totalPrice: true },
      }),
      this.db.booking.count({
        where: { status: 'CONFIRMED', checkedInAt: { not: null } },
      }),
    ]);

    const confirmedRow = groupedByStatus.find((row) => row.status === 'CONFIRMED');
    const cancelledRow = groupedByStatus.find((row) => row.status === 'CANCELLED');

    const confirmedBookings = confirmedRow?._count._all ?? 0;
    const cancelledBookings = cancelledRow?._count._all ?? 0;

    return {
      totalUsers,
      totalEvents,
      totalBookings: confirmedBookings + cancelledBookings,
      confirmedBookings,
      cancelledBookings,
      ticketsSold: confirmedRow?._sum.tickets ?? 0,
      revenue: roundCurrency(confirmedRow?._sum.totalPrice ?? 0),
      checkedInCount,
    };
  }
}

