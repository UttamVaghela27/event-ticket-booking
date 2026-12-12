import { z } from 'zod';

/**
 * Positive integer ID parameter validator shared across /api/admin/:id routes.
 */
export const adminIdParamSchema = z.object({
  id: z.coerce.number().int('id must be an integer').positive('id must be positive'),
});

/**
 * Query parameter validator for GET /api/admin/users.
 */
export const adminUsersQuerySchema = z.object({
  search: z.string().trim().optional(),
  page: z.coerce.number().int('page must be an integer').min(1, 'page must be >= 1').default(1),
  limit: z.coerce
    .number()
    .int('limit must be an integer')
    .min(1, 'limit must be >= 1')
    .max(100, 'limit must be <= 100')
    .default(10),
});

/**
 * Query parameter validator for GET /api/admin/bookings.
 */
export const adminBookingsQuerySchema = z.object({
  eventId: z.coerce
    .number()
    .int('eventId must be an integer')
    .positive('eventId must be positive')
    .optional(),
  status: z.enum(['CONFIRMED', 'CANCELLED']).optional(),
  page: z.coerce.number().int('page must be an integer').min(1, 'page must be >= 1').default(1),
  limit: z.coerce
    .number()
    .int('limit must be an integer')
    .min(1, 'limit must be >= 1')
    .max(100, 'limit must be <= 100')
    .default(10),
});
