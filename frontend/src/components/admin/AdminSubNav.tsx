import { CalendarDays, LayoutDashboard, QrCode, TicketCheck, Users } from 'lucide-react';
import { NavLink } from 'react-router-dom';

const ADMIN_TABS = [
  { to: '/admin', label: 'Dashboard', end: true, Icon: LayoutDashboard },
  { to: '/admin/events', label: 'Events', end: false, Icon: CalendarDays },
  { to: '/admin/users', label: 'Users', end: false, Icon: Users },
  { to: '/admin/bookings', label: 'Bookings', end: false, Icon: TicketCheck },
  { to: '/admin/verify', label: 'Verify Entry', end: false, Icon: QrCode },
] as const;

/**
 * Secondary horizontal navigation bar shared across all Admin console views.
 */
export function AdminSubNav() {
  return (
    <nav
      aria-label="Admin sections"
      className="mb-8 flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-2 backdrop-blur-xl"
    >
      {ADMIN_TABS.map(({ to, label, end, Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            `inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition focus:outline-none focus:ring-2 focus:ring-cyan-400 ${
              isActive
                ? 'bg-gradient-to-r from-violet-500/80 via-fuchsia-500/75 to-cyan-500/80 text-white shadow-[0_0_18px_rgba(139,92,246,0.35)]'
                : 'text-slate-300 hover:bg-white/[0.07] hover:text-white'
            }`
          }
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}

