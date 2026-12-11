import { z } from 'zod';
import { EVENT_CATEGORIES } from '../repositories/event.repository';

/**
 * Validation schema for creating a new event.
 */
export const createEventSchema = z.object({
  eventCode: z
    .string({ required_error: 'eventCode is required' })
    .trim()
    .min(1, 'eventCode is required'),
  name: z.string({ required_error: 'name is required' }).trim().min(1, 'name is required'),
  venue: z.string({ required_error: 'venue is required' }).trim().min(1, 'venue is required'),
  category: z.enum(EVENT_CATEGORIES, {
    required_error: 'category is required',
    invalid_type_error: 'category must be one of concert, conference, sports, theatre',
  }),
  dateTime: z
    .string({ required_error: 'dateTime is required' })
    .datetime({ offset: true, local: true, message: 'dateTime must be a valid ISO datetime' }),
  ticketPrice: z
    .number({ required_error: 'ticketPrice is required' })
    .finite('ticketPrice must be finite')
    .min(0, 'ticketPrice must be >= 0'),
  seatsAvailable: z
    .number({ required_error: 'seatsAvailable is required' })
    .int('seatsAvailable must be an integer')
    .min(0, 'seatsAvailable must be >= 0'),
});
