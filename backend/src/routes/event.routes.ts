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
  // Registered before any /:id route so "search" is never treated as an id parameter.
  router.get('/search', eventController.search);
  router.post('/', requireAdmin, eventController.create);
  router.put('/:id', requireAdmin, eventController.update);
  router.delete('/:id', requireAdmin, eventController.remove);

  return router;
}
