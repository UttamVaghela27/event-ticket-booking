import { z } from 'zod';

/**
 * Validation schema for POST /api/tickets/verify.
 */
export const verifyTicketSchema = z.object({
  token: z.string({ required_error: 'token is required' }),
});
