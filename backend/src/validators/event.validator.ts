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
