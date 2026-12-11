export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface BookingItem {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
  ticketToken: string | null;
  checkedInAt: string | null;
}

export interface BookingEventSummary {
  eventCode: string;
  name: string;
  venue: string;
  category?: string;
  dateTime: string;
}

export type BookingWithEvent = BookingItem & {
  event: BookingEventSummary;
};
