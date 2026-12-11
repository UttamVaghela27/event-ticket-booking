import { Router } from 'express';
import { EventController } from '../controllers/event.controller';
import { authenticate, requireAdmin } from '../middlewares/auth.middleware';

/**
 * Creates the router for event endpoints. All endpoints require authentication.
 */
export function createEventRouter(eventController: EventController): Router {
  const router = Router();

  router.use(authenticate);

  // Authenticated read/search routes (registered before /:id routes)
  router.get('/', eventController.listUpcoming);
  router.get('/search', eventController.search);

  // Admin-only management routes
  router.post('/', requireAdmin, eventController.create);
  router.put('/:id', requireAdmin, eventController.update);
  router.delete('/:id', requireAdmin, eventController.remove);
  router.post('/:id/add-seats', requireAdmin, eventController.addSeats);

  return router;
}
