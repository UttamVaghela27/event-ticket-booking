import { Router } from 'express';
import { TicketController } from '../controllers/ticket.controller';
import { authenticate, requireAdmin } from '../middlewares/auth.middleware';

/**
 * Creates the router for admin ticket verification endpoints.
 */
export function createTicketRouter(ticketController: TicketController): Router {
  const router = Router();

  router.use(authenticate, requireAdmin);
  router.post('/verify', ticketController.verify);

  return router;
}
