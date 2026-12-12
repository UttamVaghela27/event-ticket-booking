import {
  CalendarDays,
  CheckCircle2,
  DollarSign,
  RefreshCw,
  Ticket,
  TicketCheck,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../api/admin.api';
import { getApiErrorMessage } from '../api/client';
import { AdminErrorCard } from '../components/admin/AdminErrorCard';
import { AdminSubNav } from '../components/admin/AdminSubNav';
import { AdminStatsResponse } from '../types/admin.types';
import { formatCurrency } from '../utils/formatters';

interface StatCardDefinition {
  key: keyof AdminStatsResponse;
  label: string;
  getSubtitle: (stats: AdminStatsResponse) => string;
  gradientClass: string;
  Icon: typeof Users;
  format?: (val: number) => string;
}

const STAT_CARDS: StatCardDefinition[] = [
  {
    key: 'totalUsers',
    label: 'Total Users',
    getSubtitle: () => 'Registered attendee accounts',
    gradientClass: 'from-violet-500 to-fuchsia-500',
    Icon: Users,
  },
  {
    key: 'totalEvents',
    label: 'Total Events',
    getSubtitle: () => 'Active & past catalogue',
    gradientClass: 'from-cyan-500 to-blue-500',
    Icon: CalendarDays,
  },
  {
    key: 'totalBookings',
    label: 'Total Bookings',
    getSubtitle: (s) => `${s.confirmedBookings} confirmed · ${s.cancelledBookings} cancelled`,
    gradientClass: 'from-fuchsia-500 to-pink-500',
    Icon: TicketCheck,
  },
  {
    key: 'ticketsSold',
    label: 'Tickets Sold',
    getSubtitle: () => 'Confirmed seats issued',
    gradientClass: 'from-indigo-500 to-cyan-400',
    Icon: Ticket,
  },
  {
    key: 'revenue',
    label: 'Total Revenue',
    getSubtitle: () => 'Confirmed booking revenue',
    gradientClass: 'from-emerald-400 to-cyan-500',
    Icon: DollarSign,
    format: formatCurrency,
  },
  {
    key: 'checkedInCount',
    label: 'Checked In',
    getSubtitle: () => 'QR passes scanned at gate',
    gradientClass: 'from-amber-400 to-fuchsia-500',
    Icon: CheckCircle2,
  },
];

/**
 * Admin landing dashboard summarizing platform users, events, bookings, revenue, and check-ins.
 */
export function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStatsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await adminApi.getStats();
      setStats(data);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Failed to load admin statistics'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wider text-cyan-300 uppercase">
            Admin Overview
          </p>
          <h1 className="mt-1 bg-gradient-to-r from-white via-violet-100 to-cyan-200 bg-clip-text font-display text-3xl font-bold tracking-tight text-transparent">
            Operations Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Real-time snapshot of attendees, events, ticket sales, and gate check-ins.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadStats()}
          className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 text-sm font-medium text-slate-200 transition hover:border-cyan-400/40 hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-cyan-400"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          <span>Refresh stats</span>
        </button>
      </div>

      <AdminSubNav />

      {isLoading ? (
        <div
          aria-label="Loading admin stats"
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="h-36 animate-pulse rounded-2xl border border-white/10 bg-white/[0.04] p-6"
            >
              <div className="h-10 w-10 rounded-xl bg-white/10" />
              <div className="mt-4 h-4 w-28 rounded bg-white/10" />
              <div className="mt-2 h-7 w-20 rounded bg-white/10" />
            </div>
          ))}
        </div>
      ) : errorMessage ? (
        <AdminErrorCard
          title="Unable to load dashboard stats"
          message={errorMessage}
          onRetry={() => void loadStats()}
        />
      ) : (
        stats && (
          <>
            <section
              aria-label="Platform statistics"
              className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
            >
              {STAT_CARDS.map(({ key, label, getSubtitle, gradientClass, Icon, format }) => {
                const rawValue = stats[key];
                const displayValue = format ? format(rawValue) : String(rawValue);

                return (
                  <article
                    key={key}
                    className="group relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] p-6 shadow-[0_8px_32px_rgba(0,0,0,0.4)] backdrop-blur-xl transition hover:-translate-y-0.5 hover:border-violet-400/40 hover:shadow-[0_12px_40px_rgba(139,92,246,0.2)]"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
                          {label}
                        </p>
                        <p className="mt-2 font-display text-3xl font-bold text-white">
                          {displayValue}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">{getSubtitle(stats)}</p>
                      </div>

                      <div
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${gradientClass} text-white shadow-[0_0_22px_rgba(139,92,246,0.35)]`}
                      >
                        <Icon className="h-6 w-6" aria-hidden="true" />
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>

            <section className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Link
                to="/admin/events"
                className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition hover:border-cyan-400/40 hover:bg-white/[0.06] focus:outline-none focus:ring-2 focus:ring-cyan-400"
              >
                <h2 className="text-sm font-semibold text-white">Manage Events</h2>
                <p className="mt-1 text-xs text-slate-400">
                  Create shows, add capacity, and inspect per-event attendees.
                </p>
              </Link>
              <Link
                to="/admin/users"
                className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition hover:border-violet-400/40 hover:bg-white/[0.06] focus:outline-none focus:ring-2 focus:ring-cyan-400"
              >
                <h2 className="text-sm font-semibold text-white">Browse Users</h2>
                <p className="mt-1 text-xs text-slate-400">
                  Search attendees by name or email and review purchase history.
                </p>
              </Link>
              <Link
                to="/admin/bookings"
                className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition hover:border-fuchsia-400/40 hover:bg-white/[0.06] focus:outline-none focus:ring-2 focus:ring-cyan-400"
              >
                <h2 className="text-sm font-semibold text-white">Audit Bookings</h2>
                <p className="mt-1 text-xs text-slate-400">
                  Filter reservations across events by confirmation status.
                </p>
              </Link>
              <Link
                to="/admin/verify"
                className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition hover:border-emerald-400/40 hover:bg-white/[0.06] focus:outline-none focus:ring-2 focus:ring-cyan-400"
              >
                <h2 className="text-sm font-semibold text-white">Gate QR Scanner</h2>
                <p className="mt-1 text-xs text-slate-400">
                  Scan or paste QR tokens to check attendees in at the entrance.
                </p>
              </Link>
            </section>
          </>
        )
      )}
    </main>
  );
}

