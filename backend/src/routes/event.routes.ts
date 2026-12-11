import { Router } from 'express';
import { BookingController } from '../controllers/booking.controller';
import { EventController } from '../controllers/event.controller';
import { authenticate, requireAdmin } from '../middlewares/auth.middleware';

/**
 * Creates the router for event endpoints. All endpoints require authentication.
 */
export function createEventRouter(
  eventController: EventController,
  bookingController: BookingController,
): Router {
  const router = Router();

  router.use(authenticate);

  // Authenticated read/search and booking routes (static routes registered before /:id)
  router.get('/', eventController.listUpcoming);
  router.get('/search', eventController.search);
  router.post('/:id/book', bookingController.book);

  // Admin-only management routes
  router.post('/', requireAdmin, eventController.create);
  router.put('/:id', requireAdmin, eventController.update);
  router.delete('/:id', requireAdmin, eventController.remove);
  router.post('/:id/add-seats', requireAdmin, eventController.addSeats);

  return router;
}
