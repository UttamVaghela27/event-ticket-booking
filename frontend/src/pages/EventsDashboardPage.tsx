import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CalendarX2, RefreshCw } from 'lucide-react';
import { bookingsApi } from '../api/bookings.api';
import { getApiErrorMessage } from '../api/client';
import { eventsApi } from '../api/events.api';
import { BookingModal } from '../components/bookings/BookingModal';
import { EventCard } from '../components/events/EventCard';
import {
  EMPTY_EVENT_FILTERS,
  EventSearchBar,
  hasActiveEventFilters,
} from '../components/events/EventSearchBar';
import { EventSkeletonGrid } from '../components/events/EventSkeletonGrid';
import { useToast } from '../context/ToastContext';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { EventItem, EventSearchFilters } from '../types/event.types';

/**
 * Main events discovery dashboard with debounced multi-filter search and modal booking.
 */
export function EventsDashboardPage() {
  const { showToast } = useToast();

  const [filters, setFilters] = useState<EventSearchFilters>(EMPTY_EVENT_FILTERS);
  const debouncedFilters = useDebouncedValue(filters, 300);

  const [events, setEvents] = useState<EventItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [isBookingSubmitting, setIsBookingSubmitting] = useState(false);

  const fetchEvents = useCallback(async (activeFilters: EventSearchFilters) => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const data = hasActiveEventFilters(activeFilters)
        ? await eventsApi.search(activeFilters)
        : await eventsApi.listUpcoming();
      setEvents(Array.isArray(data) ? data : []);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Failed to load events'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchEvents(debouncedFilters);
  }, [debouncedFilters, fetchEvents]);

  async function handleConfirmBooking(eventId: number, tickets: number) {
    setIsBookingSubmitting(true);
    try {
      await bookingsApi.bookEvent(eventId, tickets);
      const bookedName = selectedEvent?.name ?? 'event';
      showToast(
        `Confirmed ${tickets} ${tickets === 1 ? 'ticket' : 'tickets'} for ${bookedName}!`,
        'success',
      );
      setSelectedEvent(null);
      await fetchEvents(debouncedFilters);
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Could not complete booking'), 'error');
      await fetchEvents(debouncedFilters);
    } finally {
      setIsBookingSubmitting(false);
    }
  }

  function handleClearFilters() {
    setFilters(EMPTY_EVENT_FILTERS);
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Upcoming Events</h1>
          <p className="mt-1 text-sm text-slate-600">
            Browse live concerts, conferences, sports matches, and theatre performances.
          </p>
        </div>
        {!isLoading && !errorMessage && (
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            {events.length} {events.length === 1 ? 'event' : 'events'} found
          </span>
        )}
      </div>

      <div className="mb-8">
        <EventSearchBar
          filters={filters}
          onChange={setFilters}
          onClear={handleClearFilters}
        />
      </div>

      {isLoading ? (
        <EventSkeletonGrid />
      ) : errorMessage ? (
        <section
          role="alert"
          className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 px-6 py-12 text-center"
        >
          <AlertCircle className="h-10 w-10 text-rose-600" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-semibold text-rose-900">Unable to load events</h2>
          <p className="mt-1 text-sm text-rose-700">{errorMessage}</p>
          <button
            type="button"
            onClick={() => void fetchEvents(debouncedFilters)}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:ring-offset-2"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Try again</span>
          </button>
        </section>
      ) : events.length === 0 ? (
        <section className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <CalendarX2 className="h-10 w-10 text-slate-400" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-semibold text-slate-900">No events match your view</h2>
          <p className="mt-1 max-w-md text-sm text-slate-600">
            {hasActiveEventFilters(filters)
              ? 'Try adjusting or clearing your search filters to see more upcoming events.'
              : 'There are no upcoming events scheduled right now. Check back soon!'}
          </p>
          {hasActiveEventFilters(filters) && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="mt-5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              Clear all filters
            </button>
          )}
        </section>
      ) : (
        <section aria-label="Events list" className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              onBook={(picked) => setSelectedEvent(picked)}
            />
          ))}
        </section>
      )}

      <BookingModal
        event={selectedEvent}
        isOpen={Boolean(selectedEvent)}
        isSubmitting={isBookingSubmitting}
        onClose={() => setSelectedEvent(null)}
        onConfirm={handleConfirmBooking}
      />
    </main>
  );
}
