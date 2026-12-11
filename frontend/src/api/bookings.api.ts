import { BookingItem } from '../types/booking.types';
import { apiClient } from './client';

export const bookingsApi = {
  async bookEvent(eventId: number, tickets: number): Promise<BookingItem> {
    const { data } = await apiClient.post<BookingItem>(`/api/events/${eventId}/book`, {
      tickets,
    });
    return data;
  },
};
