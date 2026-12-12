import { z } from 'zod';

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
    .max(50, 'limit must be <= 50')
    .default(10),
});

