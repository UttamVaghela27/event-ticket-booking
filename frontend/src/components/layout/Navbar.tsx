import { LogOut, QrCode, ShieldCheck, Ticket } from 'lucide-react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

function navLinkStyle(isActive: boolean): string {
  return `rounded-xl px-3 py-1.5 text-sm font-medium transition focus:outline-none focus:ring-2 focus:ring-cyan-400 ${
    isActive
      ? 'border border-violet-400/40 bg-violet-500/20 text-white shadow-[0_0_14px_rgba(139,92,246,0.25)]'
      : 'text-slate-300 hover:bg-white/10 hover:text-white'
  }`;
}

function navLinkClass({ isActive }: { isActive: boolean }): string {
  return navLinkStyle(isActive);
}

/**
 * Sticky blurred neon navigation bar displaying role-aware links and session controls.
 */
export function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const location = useLocation();
  const isAdmin = user?.role === 'ADMIN';
  const isAdminAreaActive =
    location.pathname.startsWith('/admin') && !location.pathname.startsWith('/admin/verify');

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#07080f]/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <Link
          to={isAdmin ? '/admin' : '/'}
          className="flex items-center gap-2.5 rounded-xl text-lg font-bold tracking-tight text-white focus:outline-none focus:ring-2 focus:ring-cyan-400"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-cyan-500 text-white shadow-[0_0_18px_rgba(139,92,246,0.45)]">
            <Ticket className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="bg-gradient-to-r from-white via-violet-100 to-cyan-200 bg-clip-text font-display text-transparent">
            EventPass
          </span>
        </Link>

        <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-2 sm:gap-3">
          {isAuthenticated && user ? (
            <>
              <NavLink to="/" end className={navLinkClass}>
                Events
              </NavLink>

              {!isAdmin && (
                <NavLink to="/my-bookings" className={navLinkClass}>
                  My Bookings
                </NavLink>
              )}

              {isAdmin && (
                <>
                  <NavLink to="/admin" className={() => navLinkStyle(isAdminAreaActive)}>
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="h-4 w-4 text-violet-300" aria-hidden="true" />
                      <span>Admin</span>
                    </span>
                  </NavLink>
                  <NavLink to="/admin/verify" className={navLinkClass}>
                    <span className="inline-flex items-center gap-1.5">
                      <QrCode className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                      <span>Verify</span>
                    </span>
                  </NavLink>
                </>
              )}

              <div className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 md:flex">
                <span className="text-sm font-medium text-slate-200">{user.name}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                    isAdmin
                      ? 'bg-fuchsia-500/20 text-fuchsia-300'
                      : 'bg-cyan-500/20 text-cyan-300'
                  }`}
                >
                  {user.role}
                </span>
              </div>

              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-1.5 text-sm font-medium text-slate-200 transition hover:border-white/25 hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-cyan-400"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Log out</span>
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="rounded-xl px-3 py-1.5 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-cyan-400"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="rounded-xl bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-500 px-3.5 py-1.5 text-sm font-semibold text-white shadow-[0_0_16px_rgba(139,92,246,0.35)] transition hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-cyan-400"
              >
                Create account
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
