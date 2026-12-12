import { BookingStatus } from '@prisma/client';
import { NotFoundError } from '../errors/AppError';
import {
  AdminBookingsPageResult,
  AdminDashboardStats,
  AdminEventAttendeesResult,
  AdminUserDetailResult,
  AdminUsersPageResult,
  IAdminRepository,
} from '../repositories/admin.repository';

/**
 * Business logic layer for administrative overview and reporting endpoints.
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
  }): Promise<AdminUsersPageResult> {
    return this.adminRepository.listUsers(params);
  }

  async getUserDetail(userId: number): Promise<AdminUserDetailResult> {
    const detail = await this.adminRepository.getUserDetail(userId);
    if (!detail) {
      throw new NotFoundError('User not found');
    }
    return detail;
  }

  async listBookings(params: {
    eventId?: number;
    status?: BookingStatus;
    page: number;
    limit: number;
  }): Promise<AdminBookingsPageResult> {
    return this.adminRepository.listBookings(params);
  }

  async getEventAttendees(eventId: number): Promise<AdminEventAttendeesResult> {
    const attendees = await this.adminRepository.getEventAttendees(eventId);
    if (!attendees) {
      throw new NotFoundError('Event not found');
    }
    return attendees;
  }
}
