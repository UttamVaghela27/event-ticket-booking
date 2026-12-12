import { AlertCircle, ArrowLeft, RefreshCw, Users } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { adminApi } from '../api/admin.api';
import { getApiErrorMessage } from '../api/client';
import { AdminSubNav } from '../components/admin/AdminSubNav';
import { BookingStatusBadge, CheckInBadge } from '../components/common/BookingStatusBadges';
import { AdminEventAttendeesResponse } from '../types/admin.types';
import { formatCurrency, formatEventDateTime } from '../utils/formatters';

/**
 * Admin view of event sales summary cards and attendee check-in roster.
 */
export function AdminEventAttendeesPage() {
  const { id } = useParams<{ id: string }>();
  const eventId = Number(id);

  const [data, setData] = useState<AdminEventAttendeesResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadAttendees = useCallback(async () => {
    if (!Number.isInteger(eventId) || eventId <= 0) {
      setErrorMessage('Invalid event ID.');
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    try {
      const response = await adminApi.getEventAttendees(eventId);
      setData(response);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Failed to load attendees'));
    } finally {
      setIsLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    void loadAttendees();
  }, [loadAttendees]);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-4">
        <Link
          to="/admin/events"
          className="inline-flex items-center gap-2 rounded-xl px-2 py-1 text-sm font-medium text-slate-300 transition hover:text-cyan-300 focus:outline-none focus:ring-2 focus:ring-cyan-400"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Events</span>
        </Link>
      </div>

      <AdminSubNav />

      {isLoading ? (
        <div aria-label="Loading attendees" className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-24 animate-pulse rounded-2xl border border-white/10 bg-white/[0.04]"
              />
            ))}
          </div>
          <div className="h-48 animate-pulse rounded-2xl border border-white/10 bg-white/[0.04]" />
        </div>
      ) : errorMessage ? (
        <div className="rounded-2xl border border-rose-500/35 bg-rose-500/10 p-8 text-center backdrop-blur-xl">
          <AlertCircle className="mx-auto h-10 w-10 text-rose-300" aria-hidden="true" />
          <h1 className="mt-3 text-lg font-semibold text-white">Unable to load attendees</h1>
          <p className="mt-1 text-sm text-rose-200">{errorMessage}</p>
          <button
            type="button"
            onClick={() => void loadAttendees()}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 px-4 py-2 text-sm font-semibold text-white hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-rose-400"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Try again</span>
          </button>
        </div>
      ) : (
        data && (
          <>
            <div className="mb-6">
              <span className="font-mono text-xs font-semibold text-cyan-300">
                {data.event.eventCode}
              </span>
              <h1 className="mt-1 bg-gradient-to-r from-white via-violet-100 to-cyan-200 bg-clip-text font-display text-3xl font-bold text-transparent">
                {data.event.name}
              </h1>
              <p className="mt-1 text-sm text-slate-400">
                {data.event.venue} &middot; {formatEventDateTime(data.event.dateTime)} &middot;{' '}
                {data.event.seatsAvailable} seats left
              </p>
            </div>

            <section
              aria-label="Attendees summary"
              className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4"
            >
              <article className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-xl">
                <p className="text-xs font-semibold text-slate-400 uppercase">Tickets sold</p>
                <p className="mt-2 font-display text-2xl font-bold text-white">
                  {data.summary.totalTicketsSold}
                </p>
              </article>
              <article className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-xl">
                <p className="text-xs font-semibold text-slate-400 uppercase">Checked in</p>
                <p className="mt-2 font-display text-2xl font-bold text-cyan-300">
                  {data.summary.checkedInCount}
                </p>
              </article>
              <article className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-xl">
                <p className="text-xs font-semibold text-slate-400 uppercase">Confirmed / Cancelled</p>
                <p className="mt-2 font-display text-2xl font-bold text-white">
                  {data.summary.confirmedBookings}{' '}
                  <span className="text-base font-normal text-slate-400">
                    / {data.summary.cancelledBookings}
                  </span>
                </p>
              </article>
              <article className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-xl">
                <p className="text-xs font-semibold text-slate-400 uppercase">Event revenue</p>
                <p className="mt-2 font-display text-2xl font-bold text-emerald-300">
                  {formatCurrency(data.summary.totalRevenue)}
                </p>
              </article>
            </section>

            {data.attendees.length === 0 ? (
              <div className="flex flex-col items-center rounded-2xl border border-dashed border-white/15 bg-white/[0.03] px-6 py-12 text-center backdrop-blur-xl">
                <Users className="h-10 w-10 text-slate-400" aria-hidden="true" />
                <h2 className="mt-3 text-lg font-semibold text-white">No attendees yet</h2>
                <p className="mt-1 text-sm text-slate-400">
                  Ticket holders for this event will appear here once bookings are placed.
                </p>
              </div>
            ) : (
              <>
                <div className="hidden overflow-x-auto rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl md:block">
                  <table className="min-w-full divide-y divide-white/10 text-left text-sm">
                    <thead className="bg-white/[0.04] text-xs font-semibold tracking-wider text-slate-300 uppercase">
                      <tr>
                        <th className="px-4 py-3.5">Name</th>
                        <th className="px-4 py-3.5">Email</th>
                        <th className="px-4 py-3.5">Tickets</th>
                        <th className="px-4 py-3.5">Total</th>
                        <th className="px-4 py-3.5">Status</th>
                        <th className="px-4 py-3.5">Check-in</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {data.attendees.map((att) => (
                        <tr key={att.bookingId} className="hover:bg-white/[0.04]">
                          <td className="px-4 py-3.5 font-semibold text-white">{att.name}</td>
                          <td className="px-4 py-3.5 text-slate-300">{att.email}</td>
                          <td className="px-4 py-3.5 text-slate-200">{att.tickets}</td>
                          <td className="px-4 py-3.5 font-semibold text-cyan-300">
                            {formatCurrency(att.totalPrice)}
                          </td>
                          <td className="px-4 py-3.5">
                            <BookingStatusBadge status={att.status} />
                          </td>
                          <td className="px-4 py-3.5">
                            <CheckInBadge checkedInAt={att.checkedInAt} status={att.status} showTime />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="space-y-3 md:hidden">
                  {data.attendees.map((att) => (
                    <article
                      key={att.bookingId}
                      className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-xl"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-white">{att.name}</p>
                          <p className="text-xs text-slate-400">{att.email}</p>
                        </div>
                        <BookingStatusBadge status={att.status} />
                      </div>
                      <div className="mt-3 flex items-center justify-between text-xs text-slate-300">
                        <span>
                          {att.tickets} {att.tickets === 1 ? 'ticket' : 'tickets'}
                        </span>
                        <span className="font-semibold text-cyan-300">
                          {formatCurrency(att.totalPrice)}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center justify-end">
                        <CheckInBadge checkedInAt={att.checkedInAt} status={att.status} />
                      </div>
                    </article>
                  ))}
                </div>
              </>
            )}
          </>
        )
      )}
    </main>
  );
}
