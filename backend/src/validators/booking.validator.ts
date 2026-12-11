import { z } from 'zod';

/**
 * Validation schema for POST /api/events/:id/book.
 */
export const bookTicketsSchema = z.object({
  tickets: z
    .number({
      required_error: 'tickets is required',
      invalid_type_error: 'tickets must be a whole number >= 1',
    })
    .int('tickets must be a whole number >= 1')
    .min(1, 'tickets must be a whole number >= 1'),
});

export type BookTicketsBody = z.infer<typeof bookTicketsSchema>;

/**
 * Validation schema for booking :id route parameter.
 */
export const bookingIdParamSchema = z.object({
  id: z
    .string()
    .regex(/^\d+$/, 'Booking id must be a positive integer')
    .transform(Number)
    .refine((n) => n > 0, 'Booking id must be a positive integer'),
});
