export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface BookingItem {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
}

export interface BookingEventSummary {
  eventCode: string;
  name: string;
  venue: string;
  dateTime: string;
}

export type BookingWithEvent = BookingItem & {
  event: BookingEventSummary;
};
