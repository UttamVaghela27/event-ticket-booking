import { BookingItem, BookingWithEvent } from '../types/booking.types';
import { apiClient } from './client';

export const bookingsApi = {
  async bookEvent(eventId: number, tickets: number): Promise<BookingItem> {
    const { data } = await apiClient.post<BookingItem>(`/api/events/${eventId}/book`, {
      tickets,
    });
    return data;
  },

  async getMyBookings(): Promise<BookingWithEvent[]> {
    const { data } = await apiClient.get<BookingWithEvent[]>('/api/bookings/me');
    return data;
  },

  async getBookingById(bookingId: number): Promise<BookingWithEvent> {
    const { data } = await apiClient.get<BookingWithEvent>(`/api/bookings/${bookingId}`);
    return data;
  },

  async cancelBooking(bookingId: number): Promise<BookingItem> {
    const { data } = await apiClient.post<BookingItem>(`/api/bookings/${bookingId}/cancel`);
    return data;
  },
};
