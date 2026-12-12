import {
  AdminBookingsFilterParams,
  AdminBookingsListResponse,
  AdminEventAttendeesResponse,
  AdminStatsResponse,
  AdminUserDetailResponse,
  AdminUsersListResponse,
} from '../types/admin.types';
import { apiClient } from './client';

export const adminApi = {
  async getStats(): Promise<AdminStatsResponse> {
    const { data } = await apiClient.get<AdminStatsResponse>('/api/admin/stats');
    return data;
  },

  async listUsers(params: {
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<AdminUsersListResponse> {
    const { data } = await apiClient.get<AdminUsersListResponse>('/api/admin/users', {
      params: {
        ...(params.search?.trim() ? { search: params.search.trim() } : {}),
        page: params.page ?? 1,
        limit: params.limit ?? 10,
      },
    });
    return data;
  },

  async getUserDetail(userId: number): Promise<AdminUserDetailResponse> {
    const { data } = await apiClient.get<AdminUserDetailResponse>(`/api/admin/users/${userId}`);
    return data;
  },

  async listBookings(params: AdminBookingsFilterParams): Promise<AdminBookingsListResponse> {
    const { data } = await apiClient.get<AdminBookingsListResponse>('/api/admin/bookings', {
      params: {
        ...(params.eventId ? { eventId: params.eventId } : {}),
        ...(params.userId ? { userId: params.userId } : {}),
        ...(params.status ? { status: params.status } : {}),
        page: params.page ?? 1,
        limit: params.limit ?? 10,
      },
    });
    return data;
  },

  async getEventAttendees(eventId: number): Promise<AdminEventAttendeesResponse> {
    const { data } = await apiClient.get<AdminEventAttendeesResponse>(
      `/api/admin/events/${eventId}/attendees`,
    );
    return data;
  },
};

