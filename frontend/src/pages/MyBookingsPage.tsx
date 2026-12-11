import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Calendar, MapPin, RefreshCw, Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';
import { bookingsApi } from '../api/bookings.api';
import { getApiErrorMessage } from '../api/client';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { useToast } from '../context/ToastContext';
import { BookingWithEvent } from '../types/booking.types';
import { formatCurrency, formatEventDateTime } from '../utils/formatters';

interface MyBookingsPageProps {
  now?: Date;
}

export function canCancelBooking(booking: BookingWithEvent, now: Date): boolean {
  return booking.status === 'CONFIRMED' && new Date(booking.event.dateTime) > now;
}

/**
 * Displays the authenticated user's bookings newest first with cancellation support.
 */
export function MyBookingsPage({ now = new Date() }: MyBookingsPageProps) {
  const { showToast } = useToast();

  const [bookings, setBookings] = useState<BookingWithEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [pendingCancel, setPendingCancel] = useState<BookingWithEvent | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  const fetchBookings = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await bookingsApi.getMyBookings();
      setBookings(Array.isArray(data) ? data : []);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Failed to load bookings'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchBookings();
  }, [fetchBookings]);

  async function handleConfirmCancel() {
    if (!pendingCancel) return;

    setIsCancelling(true);
    try {
      await bookingsApi.cancelBooking(pendingCancel.id);
      showToast(`Booking cancelled for ${pendingCancel.event.name}.`, 'success');
      setPendingCancel(null);
      await fetchBookings();
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Unable to cancel booking'), 'error');
      setPendingCancel(null);
    } finally {
      setIsCancelling(false);
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">My Bookings</h1>
          <p className="mt-1 text-sm text-slate-600">
            Review your reservations and cancel upcoming confirmed bookings before the event starts.
          </p>
        </div>
        {!isLoading && !errorMessage && bookings.length > 0 && (
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            {bookings.length} {bookings.length === 1 ? 'booking' : 'bookings'}
          </span>
        )}
      </div>

      {isLoading ? (
        <div aria-label="Loading bookings" className="space-y-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex justify-between">
                <div className="h-5 w-48 rounded bg-slate-200" />
                <div className="h-5 w-20 rounded-full bg-slate-200" />
              </div>
              <div className="mt-4 h-4 w-2/3 rounded bg-slate-100" />
              <div className="mt-2 h-4 w-1/3 rounded bg-slate-100" />
            </div>
          ))}
        </div>
      ) : errorMessage ? (
        <section
          role="alert"
          className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 px-6 py-12 text-center"
        >
          <AlertCircle className="h-10 w-10 text-rose-600" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-semibold text-rose-900">Unable to load bookings</h2>
          <p className="mt-1 text-sm text-rose-700">{errorMessage}</p>
          <button
            type="button"
            onClick={() => void fetchBookings()}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:ring-offset-2"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Try again</span>
          </button>
        </section>
      ) : bookings.length === 0 ? (
        <section className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <Ticket className="h-10 w-10 text-slate-400" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-semibold text-slate-900">No bookings yet</h2>
          <p className="mt-1 max-w-md text-sm text-slate-600">
            You haven&apos;t booked any event tickets yet. Discover upcoming shows and reserve your seats.
          </p>
          <Link
            to="/"
            className="mt-5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
          >
            Browse events
          </Link>
        </section>
      ) : (
        <section aria-label="Your bookings" className="space-y-4">
          {bookings.map((booking) => {
            const isConfirmed = booking.status === 'CONFIRMED';
            const cancellable = canCancelBooking(booking, now);

            return (
              <article
                key={booking.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-slate-500">
                        {booking.event.eventCode}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          isConfirmed
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : 'border-rose-200 bg-rose-50 text-rose-700'
                        }`}
                      >
                        {isConfirmed ? 'Confirmed' : 'Cancelled'}
                      </span>
                    </div>
                    <h2 className="mt-1 text-lg font-bold text-slate-900">
                      {booking.event.name}
                    </h2>
                  </div>

                  <div className="text-right">
                    <span className="block text-xs font-medium text-slate-500">Total paid</span>
                    <span className="text-lg font-bold text-slate-900">
                      {formatCurrency(booking.totalPrice)}
                    </span>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-2 border-t border-slate-100 pt-4 text-sm text-slate-600 sm:grid-cols-3">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                    <span className="truncate">{booking.event.venue}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                    <span>{formatEventDateTime(booking.event.dateTime)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Ticket className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                    <span>
                      {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <span>Booked on {formatEventDateTime(booking.bookedAt)}</span>

                  {cancellable && (
                    <button
                      type="button"
                      onClick={() => setPendingCancel(booking)}
                      className="rounded-xl border border-rose-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 focus:outline-none focus:ring-2 focus:ring-rose-500"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      )}

      <ConfirmDialog
        isOpen={Boolean(pendingCancel)}
        title="Cancel booking?"
        description={
          pendingCancel
            ? `Are you sure you want to cancel your ${pendingCancel.tickets} ${
                pendingCancel.tickets === 1 ? 'ticket' : 'tickets'
              } for ${pendingCancel.event.name}? Your seats will be released.`
            : ''
        }
        confirmLabel="Confirm cancel"
        cancelLabel="Keep booking"
        isSubmitting={isCancelling}
        onConfirm={handleConfirmCancel}
        onClose={() => setPendingCancel(null)}
      />
    </main>
  );
}
