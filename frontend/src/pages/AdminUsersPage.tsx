import { AlertCircle, RefreshCw, Search, Users } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminApi } from '../api/admin.api';
import { getApiErrorMessage } from '../api/client';
import { AdminSubNav } from '../components/admin/AdminSubNav';
import { Pagination } from '../components/common/Pagination';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { AdminUserSummary, PaginationMeta } from '../types/admin.types';
import { formatCurrency, formatEventDateTime } from '../utils/formatters';

const DEFAULT_PAGINATION: PaginationMeta = {
  page: 1,
  limit: 10,
  total: 0,
  totalPages: 1,
};

/**
 * Admin users directory with debounced search, pagination, and click-through to user details.
 */
export function AdminUsersPage() {
  const navigate = useNavigate();
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebouncedValue(searchInput, 250);
  const [page, setPage] = useState(1);

  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>(DEFAULT_PAGINATION);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  const loadUsers = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const response = await adminApi.listUsers({
        search: debouncedSearch,
        page,
        limit: 10,
      });
      setUsers(response.users);
      setPagination(response.pagination);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Failed to load users'));
    } finally {
      setIsLoading(false);
    }
  }, [debouncedSearch, page]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wider text-cyan-300 uppercase">Directory</p>
          <h1 className="mt-1 bg-gradient-to-r from-white via-violet-100 to-cyan-200 bg-clip-text font-display text-3xl font-bold tracking-tight text-transparent">
            Registered Users
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Search attendees by name or email and click any row to inspect their bookings.
          </p>
        </div>
      </div>

      <AdminSubNav />

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search users"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by name or email..."
            className="w-full rounded-xl border border-white/15 bg-white/[0.04] py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-400 backdrop-blur-xl transition focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/40"
          />
        </div>

        {searchInput && (
          <button
            type="button"
            onClick={() => setSearchInput('')}
            className="self-start rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-cyan-400 sm:self-auto"
          >
            Clear search
          </button>
        )}
      </div>

      {isLoading ? (
        <div aria-label="Loading users" className="space-y-3">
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
          <h2 className="mt-3 text-lg font-semibold text-white">Unable to load users</h2>
          <p className="mt-1 text-sm text-rose-200">{errorMessage}</p>
          <button
            type="button"
            onClick={() => void loadUsers()}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 px-4 py-2 text-sm font-semibold text-white hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-rose-400"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Try again</span>
          </button>
        </div>
      ) : users.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-white/15 bg-white/[0.03] px-6 py-14 text-center backdrop-blur-xl">
          <Users className="h-10 w-10 text-slate-400" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-semibold text-white">No users found</h2>
          <p className="mt-1 text-sm text-slate-400">
            {debouncedSearch
              ? 'No accounts match your search query.'
              : 'Registered users will appear here once accounts are created.'}
          </p>
        </div>
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-2xl border border-white/10 bg-white/[0.04] shadow-[0_8px_32px_rgba(0,0,0,0.4)] backdrop-blur-xl md:block">
            <table className="min-w-full divide-y divide-white/10 text-left text-sm">
              <thead className="bg-white/[0.04] text-xs font-semibold tracking-wider text-slate-300 uppercase">
                <tr>
                  <th className="px-4 py-3.5">Name</th>
                  <th className="px-4 py-3.5">Email</th>
                  <th className="px-4 py-3.5">Joined</th>
                  <th className="px-4 py-3.5">Bookings</th>
                  <th className="px-4 py-3.5 text-right">Total spent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {users.map((u) => (
                  <tr key={u.id} className="transition hover:bg-white/[0.05]">
                    <td className="px-4 py-3.5 font-semibold text-white">
                      <button
                        type="button"
                        aria-label={`View bookings for ${u.name}`}
                        onClick={() => navigate(`/admin/users/${u.id}`)}
                        className="text-left text-white transition hover:text-cyan-300 focus:outline-none focus:underline"
                      >
                        {u.name}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-slate-300">{u.email}</td>
                    <td className="px-4 py-3.5 text-slate-400">
                      {formatEventDateTime(u.createdAt)}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-slate-200">{u.bookingsCount}</td>
                    <td className="px-4 py-3.5 text-right font-semibold text-cyan-300">
                      {formatCurrency(u.totalSpent)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 md:hidden">
            {users.map((u) => (
              <button
                key={u.id}
                type="button"
                aria-label={`View bookings for ${u.name}`}
                onClick={() => navigate(`/admin/users/${u.id}`)}
                className="w-full rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-left backdrop-blur-xl transition hover:border-cyan-400/40 focus:outline-none focus:ring-2 focus:ring-cyan-400"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-white">{u.name}</p>
                    <p className="text-xs text-slate-400">{u.email}</p>
                  </div>
                  <span className="text-sm font-semibold text-cyan-300">
                    {formatCurrency(u.totalSpent)}
                  </span>
                </div>
                <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
                  <span>Joined {formatEventDateTime(u.createdAt)}</span>
                  <span className="font-medium text-slate-200">
                    {u.bookingsCount} {u.bookingsCount === 1 ? 'booking' : 'bookings'}
                  </span>
                </div>
              </button>
            ))}
          </div>

          <Pagination pagination={pagination} onPageChange={setPage} />
        </>
      )}
    </main>
  );
}
