import { Router } from 'express';
import { EventController } from '../controllers/event.controller';
import { authenticate, requireAdmin } from '../middlewares/auth.middleware';

/**
 * Creates the router for event endpoints. All endpoints require authentication.
 */
export function createEventRouter(eventController: EventController): Router {
  const router = Router();

  router.use(authenticate);
  router.get('/', eventController.listUpcoming);
  router.post('/', requireAdmin, eventController.create);

  return router;
}
