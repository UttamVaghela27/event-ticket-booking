import { BookingStatus } from '@prisma/client';
import { NotFoundError } from '../errors/AppError';
import {
  AdminBookingListItem,
  AdminDashboardStats,
  AdminEventAttendeesResult,
  AdminUserDetailResult,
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

  async getUserDetail(userId: number): Promise<AdminUserDetailResult> {
    const detail = await this.adminRepository.getUserDetail(userId);
    if (!detail) {
      throw new NotFoundError('User not found');
    }
    return detail;
  }

  async getEventAttendees(eventId: number): Promise<AdminEventAttendeesResult> {
    const attendees = await this.adminRepository.getEventAttendees(eventId);
    if (!attendees) {
      throw new NotFoundError('Event not found');
    }
    return attendees;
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
