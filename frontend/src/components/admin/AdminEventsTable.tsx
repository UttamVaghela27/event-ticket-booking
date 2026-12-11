import { Pencil, PlusCircle, Trash2 } from 'lucide-react';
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
 * Responsive events list rendering a scrollable table on desktop and stacked cards on mobile.
 */
export function AdminEventsTable({
  events,
  onEdit,
  onAddSeats,
  onDelete,
}: AdminEventsTableProps) {
  return (
    <>
      <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs md:block">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold tracking-wide text-slate-600 uppercase">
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
          <tbody className="divide-y divide-slate-100">
            {events.map((event) => (
              <tr key={event.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3.5 font-mono text-xs font-semibold text-slate-600">
                  {event.eventCode}
                </td>
                <td className="px-4 py-3.5 font-semibold text-slate-900">{event.name}</td>
                <td className="px-4 py-3.5 text-slate-600">{event.venue}</td>
                <td className="px-4 py-3.5">
                  <span
                    className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${getCategoryBadgeClass(event.category)}`}
                  >
                    {event.category}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-slate-600">
                  {formatEventDateTime(event.dateTime)}
                </td>
                <td className="px-4 py-3.5 font-medium text-slate-900">
                  {formatCurrency(event.ticketPrice)}
                </td>
                <td className="px-4 py-3.5 font-semibold text-slate-800">
                  {event.seatsAvailable}
                </td>
                <td className="px-4 py-3.5">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => onEdit(event)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onAddSeats(event)}
                      className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Add seats</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(event)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 focus:outline-none focus:ring-2 focus:ring-rose-500"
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
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-slate-500">
                {event.eventCode}
              </span>
              <span
                className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${getCategoryBadgeClass(event.category)}`}
              >
                {event.category}
              </span>
            </div>
            <h2 className="mt-1.5 text-base font-bold text-slate-900">{event.name}</h2>
            <p className="text-sm text-slate-600">{event.venue}</p>
            <p className="mt-1 text-xs text-slate-500">{formatEventDateTime(event.dateTime)}</p>
            <div className="mt-3 flex items-center justify-between text-sm font-semibold text-slate-900">
              <span>{formatCurrency(event.ticketPrice)}</span>
              <span>{event.seatsAvailable} seats left</span>
            </div>
            <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => onEdit(event)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => onAddSeats(event)}
                className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                Add seats
              </button>
              <button
                type="button"
                onClick={() => onDelete(event)}
                className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 focus:outline-none focus:ring-2 focus:ring-rose-500"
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
