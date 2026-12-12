import { BookingStatus, Prisma, PrismaClient, Role } from '@prisma/client';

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

export interface AdminUserListItem {
  id: number;
  name: string;
  email: string;
  role: Role;
  createdAt: Date;
  bookingsCount: number;
  totalSpent: number;
}

export interface AdminEventSummary {
  id: number;
  name: string;
  eventCode: string;
  venue: string;
  dateTime: Date;
}

export interface AdminUserContact {
  id: number;
  name: string;
  email: string;
}

export interface AdminBookingListItem {
  id: number;
  tickets: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: Date;
  checkedInAt: Date | null;
  user: AdminUserContact;
  event: AdminEventSummary;
}

export interface AdminUserBookingItem {
  id: number;
  tickets: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: Date;
  checkedInAt: Date | null;
  event: AdminEventSummary;
}

export interface AdminUserDetailResult {
  user: AdminUserListItem;
  bookings: AdminUserBookingItem[];
}

export interface AdminEventAttendeeItem {
  bookingId: number;
  userId: number;
  name: string;
  email: string;
  tickets: number;
  bookedAt: Date;
  checkedInAt: Date | null;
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
    ticketsSold: number;
    checkedIn: number;
  };
  attendees: AdminEventAttendeeItem[];
}

export interface PaginatedResult<T> {
  data: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface IAdminRepository {
  getStats(): Promise<AdminDashboardStats>;
  listUsers(params: {
    search?: string;
    page: number;
    limit: number;
  }): Promise<PaginatedResult<AdminUserListItem>>;
  getUserDetail(userId: number): Promise<AdminUserDetailResult | null>;
  getEventAttendees(eventId: number): Promise<AdminEventAttendeesResult | null>;
  listBookings(params: {
    eventId?: number;
    userId?: number;
    status?: BookingStatus;
    page: number;
    limit: number;
  }): Promise<PaginatedResult<AdminBookingListItem>>;
}

function roundCurrency(amount: number): number {
  return Number(amount.toFixed(2));
}

function sumConfirmedSpend(
  bookings: ReadonlyArray<{ status: BookingStatus; totalPrice: number }>,
): number {
  return roundCurrency(
    bookings
      .filter((booking) => booking.status === 'CONFIRMED')
      .reduce((sum, booking) => sum + booking.totalPrice, 0),
  );
}

function buildPaginatedResult<T>(
  data: T[],
  page: number,
  limit: number,
  total: number,
): PaginatedResult<T> {
  return {
    data,
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

const PUBLIC_USER_CONTACT_SELECT = {
  id: true,
  name: true,
  email: true,
} as const;

const PUBLIC_EVENT_SUMMARY_SELECT = {
  id: true,
  name: true,
  eventCode: true,
  venue: true,
  dateTime: true,
} as const;

const NEWEST_BOOKING_ORDER = [{ bookedAt: 'desc' as const }, { id: 'desc' as const }];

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

  async listUsers(params: {
    search?: string;
    page: number;
    limit: number;
  }): Promise<PaginatedResult<AdminUserListItem>> {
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
          _count: { select: { bookings: true } },
        },
      }),
    ]);

    const userIds = rows.map((row) => row.id);
    const spentRows =
      userIds.length > 0
        ? await this.db.booking.groupBy({
            by: ['userId'],
            where: { userId: { in: userIds }, status: 'CONFIRMED' },
            _sum: { totalPrice: true },
          })
        : [];

    const spentByUserId = new Map<number, number>(
      spentRows.map((row) => [row.userId, roundCurrency(row._sum.totalPrice ?? 0)]),
    );

    const data: AdminUserListItem[] = rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      createdAt: row.createdAt,
      bookingsCount: row._count.bookings,
      totalSpent: spentByUserId.get(row.id) ?? 0,
    }));

    return buildPaginatedResult(data, params.page, params.limit, total);
  }

  async listBookings(params: {
    eventId?: number;
    userId?: number;
    status?: BookingStatus;
    page: number;
    limit: number;
  }): Promise<PaginatedResult<AdminBookingListItem>> {
    const where: Prisma.BookingWhereInput = {
      ...(params.eventId !== undefined ? { eventId: params.eventId } : {}),
      ...(params.userId !== undefined ? { userId: params.userId } : {}),
      ...(params.status !== undefined ? { status: params.status } : {}),
    };

    const skip = (params.page - 1) * params.limit;

    const [total, data] = await Promise.all([
      this.db.booking.count({ where }),
      this.db.booking.findMany({
        where,
        skip,
        take: params.limit,
        orderBy: NEWEST_BOOKING_ORDER,
        select: {
          id: true,
          tickets: true,
          totalPrice: true,
          status: true,
          bookedAt: true,
          checkedInAt: true,
          user: {
            select: PUBLIC_USER_CONTACT_SELECT,
          },
          event: {
            select: PUBLIC_EVENT_SUMMARY_SELECT,
          },
        },
      }),
    ]);

    return buildPaginatedResult(data, params.page, params.limit, total);
  }

  async getUserDetail(userId: number): Promise<AdminUserDetailResult | null> {
    const row = await this.db.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        bookings: {
          orderBy: NEWEST_BOOKING_ORDER,
          select: {
            id: true,
            tickets: true,
            totalPrice: true,
            status: true,
            bookedAt: true,
            checkedInAt: true,
            event: {
              select: PUBLIC_EVENT_SUMMARY_SELECT,
            },
          },
        },
      },
    });

    if (!row) {
      return null;
    }

    const totalSpent = sumConfirmedSpend(row.bookings);

    return {
      user: {
        id: row.id,
        name: row.name,
        email: row.email,
        role: row.role,
        createdAt: row.createdAt,
        bookingsCount: row.bookings.length,
        totalSpent,
      },
      bookings: row.bookings,
    };
  }

  async getEventAttendees(eventId: number): Promise<AdminEventAttendeesResult | null> {
    const eventRow = await this.db.event.findUnique({
      where: { id: eventId },
      select: {
        id: true,
        eventCode: true,
        name: true,
        venue: true,
        category: true,
        dateTime: true,
        ticketPrice: true,
        seatsAvailable: true,
        bookings: {
          where: { status: 'CONFIRMED' },
          orderBy: NEWEST_BOOKING_ORDER,
          select: {
            id: true,
            tickets: true,
            bookedAt: true,
            checkedInAt: true,
            user: {
              select: PUBLIC_USER_CONTACT_SELECT,
            },
          },
        },
      },
    });

    if (!eventRow) {
      return null;
    }

    const attendees: AdminEventAttendeeItem[] = eventRow.bookings.map((booking) => ({
      bookingId: booking.id,
      userId: booking.user.id,
      name: booking.user.name,
      email: booking.user.email,
      tickets: booking.tickets,
      bookedAt: booking.bookedAt,
      checkedInAt: booking.checkedInAt,
    }));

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
        totalBookings: attendees.length,
        ticketsSold: attendees.reduce((sum, item) => sum + item.tickets, 0),
        checkedIn: attendees.filter((item) => item.checkedInAt !== null).length,
      },
      attendees,
    };
  }
}
