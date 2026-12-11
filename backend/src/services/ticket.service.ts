import { ITicketRepository, VerifyTicketResult } from '../repositories/ticket.repository';
import { IClock, SystemClock } from '../utils/clock';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Business logic for validating and checking in event tickets at entry.
 */
export class TicketService {
  constructor(
    private readonly ticketRepository: ITicketRepository,
    private readonly clock: IClock = new SystemClock(),
  ) {}

  async verifyTicket(rawToken: string): Promise<VerifyTicketResult> {
    const token = rawToken.trim();
    if (!UUID_REGEX.test(token)) {
      return {
        result: 'INVALID',
        message: 'Invalid ticket token',
      };
    }

    return this.ticketRepository.verifyAndCheckInAtomically(token, this.clock.now());
  }
}
