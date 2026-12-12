export interface PaginationQuery {
  page?: number;
  limit?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AdminStatsResponse {
  totalUsers: number;
  totalEvents: number;
  totalBookings: number;
  confirmedBookings: number;
  cancelledBookings: number;
  ticketsSold: number;
  revenue: number;
  checkedInCount: number;
}

export interface AdminUserSummary {
  id: number;
  name: string;
  email: string;
  role: 'USER' | 'ADMIN';
  createdAt: string;
  bookingsCount: number;
  totalSpent: number;
}

export type AdminUsersListResponse = PaginatedResponse<AdminUserSummary>;

export interface AdminEventSummary {
  id: number;
  name: string;
  eventCode: string;
  venue: string;
  dateTime: string;
}

export interface AdminUserBookingItem {
  id: number;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: 'CONFIRMED' | 'CANCELLED';
  checkedInAt: string | null;
  event: AdminEventSummary;
}

export interface AdminUserDetailResponse {
  user: AdminUserSummary;
  bookings: AdminUserBookingItem[];
}

export interface AdminBookingItem {
  id: number;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: 'CONFIRMED' | 'CANCELLED';
  checkedInAt: string | null;
  user: {
    id: number;
    name: string;
    email: string;
  };
  event: AdminEventSummary;
}

export type AdminBookingsListResponse = PaginatedResponse<AdminBookingItem>;

export interface AdminBookingsFilterParams extends PaginationQuery {
  eventId?: number;
  userId?: number;
  status?: 'CONFIRMED' | 'CANCELLED' | '';
}

export interface AdminEventAttendee {
  bookingId: number;
  userId: number;
  name: string;
  email: string;
  tickets: number;
  bookedAt: string;
  checkedInAt: string | null;
}

export interface AdminEventAttendeesResponse {
  event: {
    id: number;
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    dateTime: string;
    ticketPrice: number;
    seatsAvailable: number;
  };
  summary: {
    totalBookings: number;
    ticketsSold: number;
    checkedIn: number;
  };
  attendees: AdminEventAttendee[];
}

