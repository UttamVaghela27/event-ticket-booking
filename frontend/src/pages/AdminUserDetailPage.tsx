import { AlertCircle, ArrowLeft, Mail, RefreshCw, Ticket } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { adminApi } from '../api/admin.api';
import { getApiErrorMessage } from '../api/client';
import { AdminSubNav } from '../components/admin/AdminSubNav';
import { BookingStatusBadge, CheckInBadge } from '../components/common/BookingStatusBadges';
import { AdminUserDetailResponse } from '../types/admin.types';
import { formatCurrency, formatEventDateTime } from '../utils/formatters';

/**
 * Admin detail page displaying a user's profile summary and complete reservation history.
 */
export function AdminUserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const userId = Number(id);

  const [detail, setDetail] = useState<AdminUserDetailResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    if (!Number.isInteger(userId) || userId <= 0) {
      setErrorMessage('Invalid user ID.');
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await adminApi.getUserDetail(userId);
      setDetail(data);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Failed to load user details'));
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-4">
        <Link
          to="/admin/users"
          className="inline-flex items-center gap-2 rounded-xl px-2 py-1 text-sm font-medium text-slate-300 transition hover:text-cyan-300 focus:outline-none focus:ring-2 focus:ring-cyan-400"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Users</span>
        </Link>
      </div>

      <AdminSubNav />

      {isLoading ? (
        <div aria-label="Loading user details" className="space-y-4">
          <div className="h-32 animate-pulse rounded-2xl border border-white/10 bg-white/[0.04]" />
          <div className="h-48 animate-pulse rounded-2xl border border-white/10 bg-white/[0.04]" />
        </div>
      ) : errorMessage ? (
        <div className="rounded-2xl border border-rose-500/35 bg-rose-500/10 p-8 text-center backdrop-blur-xl">
          <AlertCircle className="mx-auto h-10 w-10 text-rose-300" aria-hidden="true" />
          <h1 className="mt-3 text-lg font-semibold text-white">Unable to load user</h1>
          <p className="mt-1 text-sm text-rose-200">{errorMessage}</p>
          <button
            type="button"
            onClick={() => void loadDetail()}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 px-4 py-2 text-sm font-semibold text-white hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-rose-400"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Try again</span>
          </button>
        </div>
      ) : (
        detail && (
          <>
            <section className="mb-8 rounded-2xl border border-white/10 bg-white/[0.04] p-6 shadow-[0_8px_32px_rgba(0,0,0,0.4)] backdrop-blur-xl">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="inline-flex rounded-full border border-cyan-400/35 bg-cyan-500/15 px-2.5 py-0.5 text-xs font-semibold text-cyan-200">
                    {detail.user.role}
                  </span>
                  <h1 className="mt-2 bg-gradient-to-r from-white via-violet-100 to-cyan-200 bg-clip-text font-display text-3xl font-bold text-transparent">
                    {detail.user.name}
                  </h1>
                  <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-slate-300">
                    <Mail className="h-4 w-4 text-slate-400" aria-hidden="true" />
                    <span>{detail.user.email}</span>
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Joined {formatEventDateTime(detail.user.createdAt)}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] px-5 py-3">
                    <p className="text-xs text-slate-400">Total bookings</p>
                    <p className="mt-1 text-2xl font-bold text-white">{detail.user.bookingsCount}</p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] px-5 py-3">
                    <p className="text-xs text-slate-400">Total spent</p>
                    <p className="mt-1 text-2xl font-bold text-cyan-300">
                      {formatCurrency(detail.user.totalSpent)}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            <h2 className="mb-4 text-lg font-semibold text-white">Booking History</h2>

            {detail.bookings.length === 0 ? (
              <div className="flex flex-col items-center rounded-2xl border border-dashed border-white/15 bg-white/[0.03] px-6 py-12 text-center backdrop-blur-xl">
                <Ticket className="h-9 w-9 text-slate-400" aria-hidden="true" />
                <p className="mt-3 text-sm text-slate-300">
                  This user has not placed any bookings yet.
                </p>
              </div>
            ) : (
              <>
                <div className="hidden overflow-x-auto rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl md:block">
                  <table className="min-w-full divide-y divide-white/10 text-left text-sm">
                    <thead className="bg-white/[0.04] text-xs font-semibold tracking-wider text-slate-300 uppercase">
                      <tr>
                        <th className="px-4 py-3.5">Event</th>
                        <th className="px-4 py-3.5">Tickets</th>
                        <th className="px-4 py-3.5">Total</th>
                        <th className="px-4 py-3.5">Booked at</th>
                        <th className="px-4 py-3.5">Status</th>
                        <th className="px-4 py-3.5">Check-in</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {detail.bookings.map((b) => (
                        <tr key={b.id} className="hover:bg-white/[0.04]">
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
                            <CheckInBadge checkedInAt={b.checkedInAt} status={b.status} showTime />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="space-y-3 md:hidden">
                  {detail.bookings.map((b) => (
                    <article
                      key={b.id}
                      className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-xl"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-white">{b.event.name}</p>
                          <p className="font-mono text-xs text-slate-400">{b.event.eventCode}</p>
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
              </>
            )}
          </>
        )
      )}
    </main>
  );
}
