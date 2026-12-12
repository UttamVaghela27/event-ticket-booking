import { Router } from 'express';
import { AdminController } from '../controllers/admin.controller';
import { authenticate, requireAdmin } from '../middlewares/auth.middleware';

/**
 * Creates the router for /api/admin endpoints (all require ADMIN role).
 */
export function createAdminRouter(adminController: AdminController): Router {
  const router = Router();

  router.use(authenticate, requireAdmin);

  router.get('/stats', adminController.getStats);
  router.get('/users', adminController.listUsers);
  router.get('/users/:id', adminController.getUserDetail);
  router.get('/bookings', adminController.listBookings);
  router.get('/events/:id/attendees', adminController.getEventAttendees);

  return router;
}
