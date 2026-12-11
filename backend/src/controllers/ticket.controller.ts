import { Request, Response } from 'express';
import { TicketService } from '../services/ticket.service';
import { verifyTicketSchema } from '../validators/ticket.validator';

/**
 * HTTP controller for admin ticket verification at event entry.
 */
export class TicketController {
  constructor(private readonly ticketService: TicketService) {}

  verify = async (req: Request, res: Response): Promise<void> => {
    const { token } = verifyTicketSchema.parse(req.body);
    const verification = await this.ticketService.verifyTicket(token);
    res.status(200).json(verification);
  };
}
