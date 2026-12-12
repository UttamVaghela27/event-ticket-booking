import { z } from 'zod';

/**
 * Positive integer ID parameter validator shared across /api/admin/:id routes.
 */
export const adminIdParamSchema = z.object({
  id: z.coerce.number().int('id must be an integer').positive('id must be positive'),
});

function emptyToUndefined(value: unknown): unknown {
  return typeof value === 'string' && value.trim() === '' ? undefined : value;
}

const optionalPositiveInt = z.preprocess(
  emptyToUndefined,
  z.coerce
    .number()
    .int('id filter must be an integer')
    .positive('id filter must be positive')
    .optional(),
);

/**
 * Shared pagination query fields reused across paginated /api/admin list endpoints.
 */
export const adminPaginationFields = {
  page: z.coerce.number().int('page must be an integer').min(1, 'page must be >= 1').default(1),
  limit: z.coerce
    .number()
    .int('limit must be an integer')
    .min(1, 'limit must be >= 1')
    .max(50, 'limit must be <= 50')
    .default(10),
};

/**
 * Query parameter validator for GET /api/admin/users.
 */
export const adminUsersQuerySchema = z.object({
  search: z.string().trim().optional(),
  ...adminPaginationFields,
});

/**
 * Query parameter validator for GET /api/admin/bookings.
 */
export const adminBookingsQuerySchema = z.object({
  eventId: optionalPositiveInt,
  userId: optionalPositiveInt,
  status: z.preprocess(emptyToUndefined, z.enum(['CONFIRMED', 'CANCELLED']).optional()),
  ...adminPaginationFields,
});
