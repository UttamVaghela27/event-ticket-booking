import { EventItem, EventMutationPayload, EventSearchFilters } from '../types/event.types';
import { apiClient } from './client';

/**
 * Maps non-empty frontend filter fields to backend GET /api/events/search query parameters.
 */
export function buildSearchParams(filters: EventSearchFilters): Record<string, string> {
  const params: Record<string, string> = {};

  if (filters.name.trim()) {
    params.name = filters.name.trim();
  }
  if (filters.venue.trim()) {
    params.venue = filters.venue.trim();
  }
  if (filters.category) {
    params.category = filters.category;
  }
  if (filters.dateFrom) {
    params.dateFrom = `${filters.dateFrom}T00:00:00.000Z`;
  }
  if (filters.dateTo) {
    params.dateTo = `${filters.dateTo}T23:59:59.999Z`;
  }
  if (filters.minPrice.trim() !== '') {
    params.minPrice = filters.minPrice.trim();
  }
  if (filters.maxPrice.trim() !== '') {
    params.maxPrice = filters.maxPrice.trim();
  }

  return params;
}

export const eventsApi = {
  async listUpcoming(): Promise<EventItem[]> {
    const { data } = await apiClient.get<EventItem[]>('/api/events');
    return data;
  },

  async search(filters: EventSearchFilters): Promise<EventItem[]> {
    const params = buildSearchParams(filters);
    const { data } = await apiClient.get<EventItem[]>('/api/events/search', { params });
    return data;
  },

  async listAllForAdmin(): Promise<EventItem[]> {
    const { data } = await apiClient.get<EventItem[]>('/api/events/search', {
      params: { dateFrom: '1970-01-01T00:00:00.000Z' },
    });
    return data;
  },

  async createEvent(payload: EventMutationPayload): Promise<EventItem> {
    const { data } = await apiClient.post<EventItem>('/api/events', payload);
    return data;
  },

  async updateEvent(id: number, payload: EventMutationPayload): Promise<EventItem> {
    const { data } = await apiClient.put<EventItem>(`/api/events/${id}`, payload);
    return data;
  },

  async deleteEvent(id: number): Promise<void> {
    await apiClient.delete(`/api/events/${id}`);
  },

  async addSeats(id: number, seats: number): Promise<EventItem> {
    const { data } = await apiClient.post<EventItem>(`/api/events/${id}/add-seats`, {
      seats,
    });
    return data;
  },
};
