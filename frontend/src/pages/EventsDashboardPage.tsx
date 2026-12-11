import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CalendarX2, RefreshCw, Sparkles } from 'lucide-react';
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
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { EventItem, EventSearchFilters } from '../types/event.types';

/**
 * Main events discovery dashboard with gradient hero, debounced multi-filter search, and modal booking.
 */
export function EventsDashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isAdmin = user?.role === 'ADMIN';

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
      <section className="relative mb-8 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-violet-950/70 via-slate-900/90 to-cyan-950/60 p-6 shadow-[0_12px_40px_rgba(0,0,0,0.45)] backdrop-blur-xl sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-300">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Live Experiences</span>
            </span>
            <h1 className="mt-3 bg-gradient-to-r from-white via-violet-100 to-cyan-200 bg-clip-text text-3xl font-bold tracking-tight text-transparent sm:text-4xl">
              Upcoming Events
            </h1>
            <p className="mt-2 text-sm text-slate-300 sm:text-base">
              Discover live concerts, conferences, sports clashes, and theatre nights with instant QR entry passes.
            </p>
          </div>
          {!isLoading && !errorMessage && (
            <span className="rounded-full border border-violet-400/30 bg-violet-500/15 px-3.5 py-1.5 text-xs font-semibold text-violet-200">
              {events.length} {events.length === 1 ? 'event' : 'events'} available
            </span>
          )}
        </div>
      </section>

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
          className="flex flex-col items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/10 px-6 py-12 text-center backdrop-blur-xl"
        >
          <AlertCircle className="h-10 w-10 text-rose-400" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-semibold text-white">Unable to load events</h2>
          <p className="mt-1 text-sm text-rose-200">{errorMessage}</p>
          <button
            type="button"
            onClick={() => void fetchEvents(debouncedFilters)}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 px-4 py-2 text-sm font-semibold text-white hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-rose-400"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Try again</span>
          </button>
        </section>
      ) : events.length === 0 ? (
        <section className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-white/[0.03] px-6 py-16 text-center backdrop-blur-xl">
          <CalendarX2 className="h-10 w-10 text-slate-400" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-semibold text-white">No events match your view</h2>
          <p className="mt-1 max-w-md text-sm text-slate-400">
            {hasActiveEventFilters(filters)
              ? 'Try adjusting or clearing your search filters to see more upcoming events.'
              : 'There are no upcoming events scheduled right now. Check back soon!'}
          </p>
          {hasActiveEventFilters(filters) && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="mt-5 rounded-xl bg-gradient-to-r from-violet-500 to-cyan-500 px-4 py-2 text-sm font-semibold text-white hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-cyan-400"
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
              isAdmin={isAdmin}
              onBook={(picked) => setSelectedEvent(picked)}
            />
          ))}
        </section>
      )}

      {!isAdmin && (
        <BookingModal
          event={selectedEvent}
          isOpen={Boolean(selectedEvent)}
          isSubmitting={isBookingSubmitting}
          onClose={() => setSelectedEvent(null)}
          onConfirm={handleConfirmBooking}
        />
      )}
    </main>
  );
}
