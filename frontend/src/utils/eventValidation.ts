import { EVENT_CATEGORIES, EventCategory } from '../types/event.types';

export interface EventFormValues {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: string;
  seatsAvailable: string;
}

export type EventFormErrors = Partial<Record<keyof EventFormValues, string>>;

/**
 * Formats an ISO timestamp for <input type="datetime-local"> (YYYY-MM-DDTHH:mm).
 */
export function toDateTimeLocalValue(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function validateEventForm(values: EventFormValues): EventFormErrors {
  const errors: EventFormErrors = {};

  if (!values.eventCode.trim()) {
    errors.eventCode = 'eventCode is required';
  }
  if (!values.name.trim()) {
    errors.name = 'name is required';
  }
  if (!values.venue.trim()) {
    errors.venue = 'venue is required';
  }
  if (!EVENT_CATEGORIES.includes(values.category)) {
    errors.category = 'Select a valid category';
  }
  if (!values.dateTime.trim() || Number.isNaN(Date.parse(values.dateTime))) {
    errors.dateTime = 'Valid date & time is required';
  }

  const price = Number(values.ticketPrice);
  if (values.ticketPrice.trim() === '' || !Number.isFinite(price) || price < 0) {
    errors.ticketPrice = 'Ticket price must be >= 0';
  }

  const seatsTrimmed = values.seatsAvailable.trim();
  if (!/^\d+$/.test(seatsTrimmed)) {
    errors.seatsAvailable = 'Seats must be a whole number >= 0';
  }

  return errors;
}

export function validateAddSeatsInput(raw: string): { value: number | null; error: string | null } {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed) || Number(trimmed) < 1) {
    return { value: null, error: 'Enter a whole number >= 1' };
  }
  return { value: Number(trimmed), error: null };
}
