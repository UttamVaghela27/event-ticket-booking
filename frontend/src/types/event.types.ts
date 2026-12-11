export const EVENT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre'] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export interface EventItem {
  id: number;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface EventSearchFilters {
  name: string;
  venue: string;
  category: EventCategory | '';
  dateFrom: string;
  dateTo: string;
  minPrice: string;
  maxPrice: string;
}

export interface EventMutationPayload {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}
