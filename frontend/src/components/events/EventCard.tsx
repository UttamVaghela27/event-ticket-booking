import { Calendar, MapPin, Ticket } from 'lucide-react';
import { EventItem } from '../../types/event.types';
import {
  formatCurrency,
  formatEventDateTime,
  getCategoryBadgeClass,
} from '../../utils/formatters';

interface EventCardProps {
  event: EventItem;
  now?: Date;
  onBook: (event: EventItem) => void;
}

function getBookButtonState(event: EventItem, now: Date) {
  const hasStarted = new Date(event.dateTime) <= now;
  const isSoldOut = event.seatsAvailable <= 0;

  if (hasStarted) {
    return { label: 'Started', disabled: true, isSoldOut };
  }
  if (isSoldOut) {
    return { label: 'Sold out', disabled: true, isSoldOut };
  }
  return { label: 'Book', disabled: false, isSoldOut };
}

/**
 * Displays an event summary card with availability status and Book trigger.
 */
export function EventCard({ event, now = new Date(), onBook }: EventCardProps) {
  const { label: buttonLabel, disabled: isDisabled, isSoldOut } = getBookButtonState(
    event,
    now,
  );

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${getCategoryBadgeClass(event.category)}`}
          >
            {event.category}
          </span>
          <span className="font-mono text-xs font-medium text-slate-500">{event.eventCode}</span>
        </div>

        <h2 className="text-lg font-bold tracking-tight text-slate-900">{event.name}</h2>

        <dl className="mt-3 space-y-2 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <dd className="truncate">{event.venue}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <dd>{formatEventDateTime(event.dateTime)}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Ticket className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <dd
              className={
                isSoldOut ? 'font-semibold text-rose-600' : 'font-medium text-slate-700'
              }
            >
              {isSoldOut ? '0 seats left' : `${event.seatsAvailable} seats left`}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
        <div>
          <span className="block text-xs font-medium text-slate-500">Price per ticket</span>
          <span className="text-lg font-bold text-slate-900">
            {formatCurrency(event.ticketPrice)}
          </span>
        </div>

        <button
          type="button"
          disabled={isDisabled}
          onClick={() => onBook(event)}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 ${
            isDisabled
              ? 'cursor-not-allowed bg-slate-100 text-slate-400'
              : 'bg-indigo-600 text-white shadow-sm hover:bg-indigo-700'
          }`}
        >
          {buttonLabel}
        </button>
      </div>
    </article>
  );
}
