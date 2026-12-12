import { AlertCircle, RefreshCw, RotateCcw, TicketCheck } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../api/admin.api';
import { getApiErrorMessage } from '../api/client';
import { eventsApi } from '../api/events.api';
import { AdminSubNav } from '../components/admin/AdminSubNav';
import { BookingStatusBadge, CheckInBadge } from '../components/common/BookingStatusBadges';
import { Pagination } from '../components/common/Pagination';
import { AdminBookingItem, PaginationMeta } from '../types/admin.types';
import { EventItem } from '../types/event.types';
import { formatCurrency, formatEventDateTime } from '../utils/formatters';

const DEFAULT_PAGINATION: PaginationMeta = {
  page: 1,
  limit: 10,
  total: 0,
  totalPages: 1,
};

/**
 * Admin bookings log with event/status filtering, pagination, and responsive mobile cards.
 */
export function AdminBookingsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<'CONFIRMED' | 'CANCELLED' | ''>('');
  const [page, setPage] = useState(1);

  const [bookings, setBookings] = useState<AdminBookingItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>(DEFAULT_PAGINATION);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    void eventsApi
      .listAllForAdmin()
      .then((data) => setEvents(Array.isArray(data) ? data : []))
      .catch(() => {
        // Dropdown filter options fail silently so bookings list still loads cleanly.
      });
  }, []);

  const loadBookings = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const eventIdNum = selectedEventId ? Number(selectedEventId) : undefined;
      const response = await adminApi.listBookings({
        eventId: eventIdNum,
        status: selectedStatus,
        page,
        limit: 10,
      });
      setBookings(response.bookings);
      setPagination(response.pagination);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Failed to load bookings'));
    } finally {
      setIsLoading(false);
    }
  }, [page, selectedEventId, selectedStatus]);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  function handleClearFilters() {
    setSelectedEventId('');
    setSelectedStatus('');
    setPage(1);
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wider text-cyan-300 uppercase">Orders</p>
          <h1 className="mt-1 bg-gradient-to-r from-white via-violet-100 to-cyan-200 bg-clip-text font-display text-3xl font-bold tracking-tight text-transparent">
            All Bookings
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Inspect reservations across all events, filter by status, and monitor check-ins.
          </p>
        </div>
      </div>

      <AdminSubNav />

      <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 backdrop-blur-xl sm:flex-row sm:items-end">
        <div className="flex-1">
          <label
            htmlFor="admin-bookings-event-filter"
            className="mb-1.5 block text-xs font-semibold tracking-wide text-slate-300 uppercase"
          >
            Event
          </label>
          <select
            id="admin-bookings-event-filter"
            aria-label="Filter by event"
            value={selectedEventId}
            onChange={(e) => {
              setSelectedEventId(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-white/15 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/40"
          >
            <option value="">All events</option>
            {events.map((ev) => (
              <option key={ev.id} value={String(ev.id)}>
                {ev.name} ({ev.eventCode})
              </option>
            ))}
          </select>
        </div>

        <div className="sm:w-52">
          <label
            htmlFor="admin-bookings-status-filter"
            className="mb-1.5 block text-xs font-semibold tracking-wide text-slate-300 uppercase"
          >
            Status
          </label>
          <select
            id="admin-bookings-status-filter"
            aria-label="Filter by status"
            value={selectedStatus}
            onChange={(e) => {
              setSelectedStatus(e.target.value as 'CONFIRMED' | 'CANCELLED' | '');
              setPage(1);
            }}
            className="w-full rounded-xl border border-white/15 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/40"
          >
            <option value="">All statuses</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>

        <button
          type="button"
          onClick={handleClearFilters}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-cyan-400"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>Clear</span>
        </button>
      </div>

      {isLoading ? (
        <div aria-label="Loading bookings" className="space-y-3">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className="h-14 animate-pulse rounded-xl border border-white/10 bg-white/[0.04]"
            />
          ))}
        </div>
      ) : errorMessage ? (
        <div className="rounded-2xl border border-rose-500/35 bg-rose-500/10 p-8 text-center backdrop-blur-xl">
          <AlertCircle className="mx-auto h-10 w-10 text-rose-300" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-semibold text-white">Unable to load bookings</h2>
          <p className="mt-1 text-sm text-rose-200">{errorMessage}</p>
          <button
            type="button"
            onClick={() => void loadBookings()}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 px-4 py-2 text-sm font-semibold text-white hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-rose-400"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Try again</span>
          </button>
        </div>
      ) : bookings.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-white/15 bg-white/[0.03] px-6 py-14 text-center backdrop-blur-xl">
          <TicketCheck className="h-10 w-10 text-slate-400" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-semibold text-white">No bookings found</h2>
          <p className="mt-1 text-sm text-slate-400">
            No bookings match the selected filters.
          </p>
        </div>
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-2xl border border-white/10 bg-white/[0.04] shadow-[0_8px_32px_rgba(0,0,0,0.4)] backdrop-blur-xl md:block">
            <table className="min-w-full divide-y divide-white/10 text-left text-sm">
              <thead className="bg-white/[0.04] text-xs font-semibold tracking-wider text-slate-300 uppercase">
                <tr>
                  <th className="px-4 py-3.5">User</th>
                  <th className="px-4 py-3.5">Event</th>
                  <th className="px-4 py-3.5">Tickets</th>
                  <th className="px-4 py-3.5">Total</th>
                  <th className="px-4 py-3.5">Booked at</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Check-in</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-white/[0.04]">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-white">{b.user.name}</p>
                      <p className="text-xs text-slate-400">{b.user.email}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-white">{b.event.name}</p>
                      <p className="font-mono text-xs text-slate-400">{b.event.eventCode}</p>
                    </td>
                    <td className="px-4 py-3.5 text-slate-200">{b.tickets}</td>
                    <td className="px-4 py-3.5 font-semibold text-cyan-300">
                      {formatCurrency(b.totalPrice)}
                    </td>
                    <td className="px-4 py-3.5 text-slate-400">
                      {formatEventDateTime(b.bookedAt)}
                    </td>
                    <td className="px-4 py-3.5">
                      <BookingStatusBadge status={b.status} />
                    </td>
                    <td className="px-4 py-3.5">
                      <CheckInBadge checkedInAt={b.checkedInAt} status={b.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 md:hidden">
            {bookings.map((b) => (
              <article
                key={b.id}
                className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-xl"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-white">{b.event.name}</p>
                    <p className="text-xs text-slate-400">
                      {b.user.name} &middot; {b.user.email}
                    </p>
                  </div>
                  <BookingStatusBadge status={b.status} />
                </div>
                <div className="mt-3 flex items-center justify-between text-xs text-slate-300">
                  <span>
                    {b.tickets} {b.tickets === 1 ? 'ticket' : 'tickets'}
                  </span>
                  <span className="font-semibold text-cyan-300">
                    {formatCurrency(b.totalPrice)}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                  <span>{formatEventDateTime(b.bookedAt)}</span>
                  <CheckInBadge checkedInAt={b.checkedInAt} status={b.status} />
                </div>
              </article>
            ))}
          </div>

          <Pagination pagination={pagination} onPageChange={setPage} />
        </>
      )}
    </main>
  );
}
