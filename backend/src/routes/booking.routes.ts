import { Router } from 'express';
import { BookingController } from '../controllers/booking.controller';
import { authenticate } from '../middlewares/auth.middleware';

/**
 * Creates the router for booking endpoints. All endpoints require authentication.
 */
export function createBookingRouter(bookingController: BookingController): Router {
  const router = Router();

  router.use(authenticate);
  router.get('/me', bookingController.getMyBookings);
  router.get('/:id', bookingController.getById);
  router.post('/:id/cancel', bookingController.cancel);

  return router;
}
