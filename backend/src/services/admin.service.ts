import { BookingStatus } from '@prisma/client';
import {
  AdminBookingListItem,
  AdminDashboardStats,
  AdminUserListItem,
  IAdminRepository,
  PaginatedResult,
} from '../repositories/admin.repository';

/**
 * Business logic layer for admin reporting endpoints.
 */
export class AdminService {
  constructor(private readonly adminRepository: IAdminRepository) {}

  async getStats(): Promise<AdminDashboardStats> {
    return this.adminRepository.getStats();
  }

  async listUsers(params: {
    search?: string;
    page: number;
    limit: number;
  }): Promise<PaginatedResult<AdminUserListItem>> {
    return this.adminRepository.listUsers(params);
  }

  async listBookings(params: {
    eventId?: number;
    userId?: number;
    status?: BookingStatus;
    page: number;
    limit: number;
  }): Promise<PaginatedResult<AdminBookingListItem>> {
    return this.adminRepository.listBookings(params);
  }
}
