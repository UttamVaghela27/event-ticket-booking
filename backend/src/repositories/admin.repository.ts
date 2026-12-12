import { BookingStatus, Prisma, PrismaClient, Role } from '@prisma/client';

export interface AdminDashboardStats {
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
  role: Role;
  createdAt: Date;
  bookingsCount: number;
  totalSpent: number;
}

export interface AdminUserBookingItem {
  id: number;
  tickets: number;
  totalPrice: number;
  bookedAt: Date;
  status: BookingStatus;
  checkedInAt: Date | null;
  event: {
    id: number;
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    dateTime: Date;
  };
}

export interface AdminUserDetailResult {
  user: AdminUserSummary;
  bookings: AdminUserBookingItem[];
}

export interface AdminBookingListItem {
  id: number;
  tickets: number;
  totalPrice: number;
  bookedAt: Date;
  status: BookingStatus;
  checkedInAt: Date | null;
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
    dateTime: Date;
  };
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AdminUsersPageResult {
  users: AdminUserSummary[];
  pagination: PaginationMeta;
}

export interface AdminBookingsPageResult {
  bookings: AdminBookingListItem[];
  pagination: PaginationMeta;
}

export interface AdminEventAttendeesResult {
  event: {
    id: number;
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    dateTime: Date;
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
  attendees: Array<{
    bookingId: number;
    userId: number;
    name: string;
    email: string;
    tickets: number;
    totalPrice: number;
    bookedAt: Date;
    status: BookingStatus;
    checkedInAt: Date | null;
  }>;
}

export interface IAdminRepository {
  getStats(): Promise<AdminDashboardStats>;
  listUsers(params: { search?: string; page: number; limit: number }): Promise<AdminUsersPageResult>;
  getUserDetail(userId: number): Promise<AdminUserDetailResult | null>;
  listBookings(params: {
    eventId?: number;
    status?: BookingStatus;
    page: number;
    limit: number;
  }): Promise<AdminBookingsPageResult>;
  getEventAttendees(eventId: number): Promise<AdminEventAttendeesResult | null>;
}

/**
 * Prisma-backed repository for admin analytics, user/booking listings, and event attendees.
 */
export class PrismaAdminRepository implements IAdminRepository {
  constructor(private readonly db: PrismaClient) {}

  async getStats(): Promise<AdminDashboardStats> {
    const [totalUsers, totalEvents, totalBookings, confirmedAgg, checkedInCount] =
      await Promise.all([
        this.db.user.count({ where: { role: 'USER' } }),
        this.db.event.count(),
        this.db.booking.count(),
        this.db.booking.aggregate({
          where: { status: 'CONFIRMED' },
          _sum: { tickets: true, totalPrice: true },
        }),
        this.db.booking.count({
          where: { status: 'CONFIRMED', checkedInAt: { not: null } },
        }),
      ]);

    return {
      totalUsers,
      totalEvents,
      totalBookings,
      ticketsSold: confirmedAgg._sum.tickets ?? 0,
      totalRevenue: confirmedAgg._sum.totalPrice ?? 0,
      checkedInCount,
    };
  }

  async listUsers(params: {
    search?: string;
    page: number;
    limit: number;
  }): Promise<AdminUsersPageResult> {
    const where: Prisma.UserWhereInput = {
      role: 'USER',
      ...(params.search
        ? {
            OR: [
              { name: { contains: params.search } },
              { email: { contains: params.search } },
            ],
          }
        : {}),
    };

    const skip = (params.page - 1) * params.limit;

    const [total, rows] = await Promise.all([
      this.db.user.count({ where }),
      this.db.user.findMany({
        where,
        skip,
        take: params.limit,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          createdAt: true,
          bookings: {
            select: {
              status: true,
              totalPrice: true,
            },
          },
        },
      }),
    ]);

    const users: AdminUserSummary[] = rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      createdAt: row.createdAt,
      bookingsCount: row.bookings.length,
      totalSpent: row.bookings
        .filter((b) => b.status === 'CONFIRMED')
        .reduce((sum, b) => sum + b.totalPrice, 0),
    }));

    return {
      users,
      pagination: {
        page: params.page,
        limit: params.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / params.limit)),
      },
    };
  }

  async getUserDetail(userId: number): Promise<AdminUserDetailResult | null> {
    const userRow = await this.db.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        bookings: {
          orderBy: [{ bookedAt: 'desc' }, { id: 'desc' }],
          select: {
            id: true,
            tickets: true,
            totalPrice: true,
            bookedAt: true,
            status: true,
            checkedInAt: true,
            event: {
              select: {
                id: true,
                eventCode: true,
                name: true,
                venue: true,
                category: true,
                dateTime: true,
              },
            },
          },
        },
      },
    });

    if (!userRow) {
      return null;
    }

    const totalSpent = userRow.bookings
      .filter((b) => b.status === 'CONFIRMED')
      .reduce((sum, b) => sum + b.totalPrice, 0);

    return {
      user: {
        id: userRow.id,
        name: userRow.name,
        email: userRow.email,
        role: userRow.role,
        createdAt: userRow.createdAt,
        bookingsCount: userRow.bookings.length,
        totalSpent,
      },
      bookings: userRow.bookings,
    };
  }

  async listBookings(params: {
    eventId?: number;
    status?: BookingStatus;
    page: number;
    limit: number;
  }): Promise<AdminBookingsPageResult> {
    const where: Prisma.BookingWhereInput = {
      ...(params.eventId !== undefined ? { eventId: params.eventId } : {}),
      ...(params.status !== undefined ? { status: params.status } : {}),
    };

    const skip = (params.page - 1) * params.limit;

    const [total, bookings] = await Promise.all([
      this.db.booking.count({ where }),
      this.db.booking.findMany({
        where,
        skip,
        take: params.limit,
        orderBy: [{ bookedAt: 'desc' }, { id: 'desc' }],
        select: {
          id: true,
          tickets: true,
          totalPrice: true,
          bookedAt: true,
          status: true,
          checkedInAt: true,
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          event: {
            select: {
              id: true,
              eventCode: true,
              name: true,
              venue: true,
              category: true,
              dateTime: true,
            },
          },
        },
      }),
    ]);

    return {
      bookings,
      pagination: {
        page: params.page,
        limit: params.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / params.limit)),
      },
    };
  }

  async getEventAttendees(eventId: number): Promise<AdminEventAttendeesResult | null> {
    const eventRow = await this.db.event.findUnique({
      where: { id: eventId },
      include: {
        bookings: {
          orderBy: [{ bookedAt: 'desc' }, { id: 'desc' }],
          select: {
            id: true,
            tickets: true,
            totalPrice: true,
            bookedAt: true,
            status: true,
            checkedInAt: true,
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },
    });

    if (!eventRow) {
      return null;
    }

    const confirmed = eventRow.bookings.filter((b) => b.status === 'CONFIRMED');
    const cancelled = eventRow.bookings.filter((b) => b.status === 'CANCELLED');

    return {
      event: {
        id: eventRow.id,
        eventCode: eventRow.eventCode,
        name: eventRow.name,
        venue: eventRow.venue,
        category: eventRow.category,
        dateTime: eventRow.dateTime,
        ticketPrice: eventRow.ticketPrice,
        seatsAvailable: eventRow.seatsAvailable,
      },
      summary: {
        totalBookings: eventRow.bookings.length,
        confirmedBookings: confirmed.length,
        cancelledBookings: cancelled.length,
        totalTicketsSold: confirmed.reduce((sum, b) => sum + b.tickets, 0),
        checkedInCount: confirmed.filter((b) => b.checkedInAt !== null).length,
        totalRevenue: confirmed.reduce((sum, b) => sum + b.totalPrice, 0),
      },
      attendees: eventRow.bookings.map((booking) => ({
        bookingId: booking.id,
        userId: booking.user.id,
        name: booking.user.name,
        email: booking.user.email,
        tickets: booking.tickets,
        totalPrice: booking.totalPrice,
        bookedAt: booking.bookedAt,
        status: booking.status,
        checkedInAt: booking.checkedInAt,
      })),
    };
  }
}
