export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AdminStatsResponse {
  totalUsers: number;
  totalEvents: number;
  totalBookings: number;
  ticketsSold: number;
  totalRevenue: number;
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

export interface AdminUsersListResponse {
  users: AdminUserSummary[];
  pagination: PaginationMeta;
}

export interface AdminUserBookingItem {
  id: number;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: 'CONFIRMED' | 'CANCELLED';
  checkedInAt: string | null;
  event: {
    id: number;
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    dateTime: string;
  };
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
  event: {
    id: number;
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    dateTime: string;
  };
}

export interface AdminBookingsListResponse {
  bookings: AdminBookingItem[];
  pagination: PaginationMeta;
}

export interface AdminBookingsFilterParams {
  eventId?: number;
  status?: 'CONFIRMED' | 'CANCELLED' | '';
  page?: number;
  limit?: number;
}

export interface AdminEventAttendee {
  bookingId: number;
  userId: number;
  name: string;
  email: string;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: 'CONFIRMED' | 'CANCELLED';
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
    confirmedBookings: number;
    cancelledBookings: number;
    totalTicketsSold: number;
    checkedInCount: number;
    totalRevenue: number;
  };
  attendees: AdminEventAttendee[];
}
