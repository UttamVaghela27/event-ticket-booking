import { Pencil, PlusCircle, Trash2, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EventItem } from '../../types/event.types';
import {
  formatCurrency,
  formatEventDateTime,
  getCategoryBadgeClass,
} from '../../utils/formatters';

interface AdminEventsTableProps {
  events: EventItem[];
  onEdit: (event: EventItem) => void;
  onAddSeats: (event: EventItem) => void;
  onDelete: (event: EventItem) => void;
}

/**
 * Responsive dark-glass events list rendering a scrollable table on desktop and cards on mobile.
 */
export function AdminEventsTable({
  events,
  onEdit,
  onAddSeats,
  onDelete,
}: AdminEventsTableProps) {
  return (
    <>
      <div className="hidden overflow-x-auto rounded-2xl border border-white/10 bg-white/[0.04] shadow-[0_8px_32px_rgba(0,0,0,0.4)] backdrop-blur-xl md:block">
        <table className="min-w-full divide-y divide-white/10 text-left text-sm">
          <thead className="bg-white/[0.04] text-xs font-semibold tracking-wider text-slate-300 uppercase">
            <tr>
              <th className="px-4 py-3.5">Code</th>
              <th className="px-4 py-3.5">Name</th>
              <th className="px-4 py-3.5">Venue</th>
              <th className="px-4 py-3.5">Category</th>
              <th className="px-4 py-3.5">Date</th>
              <th className="px-4 py-3.5">Price</th>
              <th className="px-4 py-3.5">Seats</th>
              <th className="px-4 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {events.map((event) => (
              <tr key={event.id} className="transition hover:bg-white/[0.04]">
                <td className="px-4 py-3.5 font-mono text-xs font-semibold text-slate-400">
                  {event.eventCode}
                </td>
                <td className="px-4 py-3.5 font-semibold text-white">{event.name}</td>
                <td className="px-4 py-3.5 text-slate-300">{event.venue}</td>
                <td className="px-4 py-3.5">
                  <span
                    className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${getCategoryBadgeClass(event.category)}`}
                  >
                    {event.category}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-slate-300">
                  {formatEventDateTime(event.dateTime)}
                </td>
                <td className="px-4 py-3.5 font-medium text-cyan-200">
                  {formatCurrency(event.ticketPrice)}
                </td>
                <td className="px-4 py-3.5 font-semibold text-white">
                  {event.seatsAvailable}
                </td>
                <td className="px-4 py-3.5">
                  <div className="flex items-center justify-end gap-2">
                    <Link
                      to={`/admin/events/${event.id}/attendees`}
                      className="inline-flex items-center gap-1 rounded-lg border border-violet-400/35 bg-violet-500/15 px-2.5 py-1 text-xs font-semibold text-violet-200 transition hover:bg-violet-500/25 focus:outline-none focus:ring-2 focus:ring-cyan-400"
                    >
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Attendees</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => onEdit(event)}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1 text-xs font-semibold text-slate-200 transition hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-cyan-400"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onAddSeats(event)}
                      className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/35 bg-cyan-500/15 px-2.5 py-1 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25 focus:outline-none focus:ring-2 focus:ring-cyan-400"
                    >
                      <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Add seats</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(event)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/15 px-2.5 py-1 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/25 focus:outline-none focus:ring-2 focus:ring-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-4 md:hidden">
        {events.map((event) => (
          <article
            key={event.id}
            className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 shadow-sm backdrop-blur-xl"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-slate-400">
                {event.eventCode}
              </span>
              <span
                className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${getCategoryBadgeClass(event.category)}`}
              >
                {event.category}
              </span>
            </div>
            <h2 className="mt-1.5 text-base font-bold text-white">{event.name}</h2>
            <p className="text-sm text-slate-300">{event.venue}</p>
            <p className="mt-1 text-xs text-slate-400">{formatEventDateTime(event.dateTime)}</p>
            <div className="mt-3 flex items-center justify-between text-sm font-semibold text-white">
              <span className="text-cyan-200">{formatCurrency(event.ticketPrice)}</span>
              <span>{event.seatsAvailable} seats left</span>
            </div>
            <div className="mt-4 flex flex-wrap gap-2 border-t border-white/10 pt-3">
              <Link
                to={`/admin/events/${event.id}/attendees`}
                className="rounded-lg border border-violet-400/35 bg-violet-500/15 px-3 py-1.5 text-xs font-semibold text-violet-200 focus:outline-none focus:ring-2 focus:ring-cyan-400"
              >
                Attendees
              </Link>
              <button
                type="button"
                onClick={() => onEdit(event)}
                className="rounded-lg border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-400"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => onAddSeats(event)}
                className="rounded-lg border border-cyan-400/35 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 focus:outline-none focus:ring-2 focus:ring-cyan-400"
              >
                Add seats
              </button>
              <button
                type="button"
                onClick={() => onDelete(event)}
                className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-300 focus:outline-none focus:ring-2 focus:ring-rose-400"
              >
                Delete
              </button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
