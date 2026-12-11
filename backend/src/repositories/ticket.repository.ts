import { PrismaClient } from '@prisma/client';

export type VerifyTicketResultType =
  | 'ALLOWED'
  | 'ALREADY_USED'
  | 'CANCELLED'
  | 'INVALID'
  | 'NOT_FOUND';

export interface VerifyTicketResult {
  result: VerifyTicketResultType;
  message: string;
  bookingId?: number;
  eventName?: string;
  eventCode?: string;
  attendeeName?: string;
  tickets?: number;
  checkedInAt?: Date | null;
}

/**
 * Persistence abstraction for ticket verification and atomic check-in.
 */
export interface ITicketRepository {
  verifyAndCheckInAtomically(token: string, now: Date): Promise<VerifyTicketResult>;
}

/**
 * Prisma-backed implementation of ITicketRepository.
 */
export class PrismaTicketRepository implements ITicketRepository {
  constructor(private readonly db: PrismaClient) {}

  async verifyAndCheckInAtomically(token: string, now: Date): Promise<VerifyTicketResult> {
    return this.db.$transaction(async (tx) => {
      // Conditional update first ensures only one concurrent gate scan can check in a ticket.
      const updated = await tx.booking.updateMany({
        where: {
          ticketToken: token,
          status: 'CONFIRMED',
          checkedInAt: null,
        },
        data: {
          checkedInAt: now,
        },
      });

      const booking = await tx.booking.findUnique({
        where: { ticketToken: token },
        include: {
          event: { select: { name: true, eventCode: true } },
          user: { select: { name: true } },
        },
      });

      if (!booking) {
        return {
          result: 'NOT_FOUND',
          message: 'Ticket not found',
        };
      }

      const details = {
        bookingId: booking.id,
        eventName: booking.event.name,
        eventCode: booking.event.eventCode,
        attendeeName: booking.user.name,
        tickets: booking.tickets,
      };

      if (updated.count === 1) {
        return {
          result: 'ALLOWED',
          message: 'Entry allowed',
          ...details,
          checkedInAt: now,
        };
      }

      if (booking.status === 'CANCELLED') {
        return {
          result: 'CANCELLED',
          message: 'Ticket has been cancelled',
          ...details,
        };
      }

      return {
        result: 'ALREADY_USED',
        message: 'Ticket has already been checked in',
        ...details,
        checkedInAt: booking.checkedInAt,
      };
    });
  }
}
