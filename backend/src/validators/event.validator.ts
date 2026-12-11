import { z } from 'zod';
import { EVENT_CATEGORIES } from '../repositories/event.repository';

export const nonEmptyTrimmedString = (fieldName: string) =>
  z.string({ required_error: `${fieldName} is required` }).trim().min(1, `${fieldName} is required`);

export const eventCategorySchema = z.enum(EVENT_CATEGORIES, {
  required_error: 'category is required',
  invalid_type_error: 'category must be one of concert, conference, sports, theatre',
});

export const isoDateTimeSchema = z
  .string({ required_error: 'dateTime is required' })
  .datetime({ offset: true, local: true, message: 'dateTime must be a valid ISO datetime' });

export const ticketPriceSchema = z
  .number({ required_error: 'ticketPrice is required' })
  .finite('ticketPrice must be finite')
  .min(0, 'ticketPrice must be >= 0');

export const seatsAvailableSchema = z
  .number({ required_error: 'seatsAvailable is required' })
  .int('seatsAvailable must be an integer')
  .min(0, 'seatsAvailable must be >= 0');

/**
 * Validation schema for creating a new event.
 */
export const createEventSchema = z.object({
  eventCode: nonEmptyTrimmedString('eventCode'),
  name: nonEmptyTrimmedString('name'),
  venue: nonEmptyTrimmedString('venue'),
  category: eventCategorySchema,
  dateTime: isoDateTimeSchema,
  ticketPrice: ticketPriceSchema,
  seatsAvailable: seatsAvailableSchema,
});

export type CreateEventBody = z.infer<typeof createEventSchema>;

const optionalIsoDateOrDateTimeQuery = z
  .string()
  .datetime({ offset: true, local: true, message: 'Must be a valid ISO date or datetime' })
  .or(z.string().date('Must be a valid ISO date or datetime'))
  .optional();

const optionalNonNegativeNumberQuery = z
  .string()
  .refine((val) => val.trim() !== '' && Number.isFinite(Number(val)) && Number(val) >= 0, {
    message: 'Price filter must be a non-negative number',
  })
  .transform(Number)
  .optional();

/**
 * Validation schema for GET /api/events/search query parameters.
 */
export const searchEventsQuerySchema = z
  .object({
    name: z.string().trim().min(1, 'name cannot be empty').optional(),
    venue: z.string().trim().min(1, 'venue cannot be empty').optional(),
    category: eventCategorySchema.optional(),
    dateFrom: optionalIsoDateOrDateTimeQuery,
    dateTo: optionalIsoDateOrDateTimeQuery,
    minPrice: optionalNonNegativeNumberQuery,
    maxPrice: optionalNonNegativeNumberQuery,
  })
  .superRefine((data, ctx) => {
    if (data.minPrice !== undefined && data.maxPrice !== undefined && data.minPrice > data.maxPrice) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'minPrice cannot be greater than maxPrice',
        path: ['minPrice'],
      });
    }
    if (data.dateFrom && data.dateTo && new Date(data.dateFrom) > new Date(data.dateTo)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'dateFrom cannot be after dateTo',
        path: ['dateFrom'],
      });
    }
  });

export type SearchEventsQuery = z.infer<typeof searchEventsQuerySchema>;

/**
 * Validation schema for route :id parameter.
 */
export const eventIdParamSchema = z.object({
  id: z
    .string()
    .regex(/^\d+$/, 'Event id must be a positive integer')
    .transform(Number)
    .refine((n) => n > 0, 'Event id must be a positive integer'),
});

/**
 * Validation schema for updating event details (PUT /api/events/:id).
 */
export const updateEventSchema = createEventSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update',
  });

export type UpdateEventBody = z.infer<typeof updateEventSchema>;

/**
 * Validation schema for POST /api/events/:id/add-seats.
 */
export const addSeatsSchema = z.object({
  seats: z
    .number({ required_error: 'seats is required' })
    .int('seats must be a whole number')
    .min(1, 'seats must be >= 1'),
});

export type AddSeatsBody = z.infer<typeof addSeatsSchema>;
