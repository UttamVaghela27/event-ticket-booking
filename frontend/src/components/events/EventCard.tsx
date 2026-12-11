import { Calendar, MapPin, ShieldCheck, Ticket } from 'lucide-react';
import { EventItem } from '../../types/event.types';
import {
  formatCurrency,
  formatEventDateTime,
  getCategoryBadgeClass,
} from '../../utils/formatters';

interface EventCardProps {
  event: EventItem;
  now?: Date;
  isAdmin?: boolean;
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
 * Glassmorphism event card with availability status, neon hover glow, and role-aware booking trigger.
 */
export function EventCard({
  event,
  now = new Date(),
  isAdmin = false,
  onBook,
}: EventCardProps) {
  const { label: buttonLabel, disabled: isDisabled, isSoldOut } = getBookButtonState(
    event,
    now,
  );

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.04] p-5 shadow-[0_8px_32px_rgba(0,0,0,0.4)] backdrop-blur-xl transition duration-200 hover:-translate-y-1 hover:border-violet-400/40 hover:shadow-[0_0_28px_rgba(139,92,246,0.22)]">
      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${getCategoryBadgeClass(event.category)}`}
          >
            {event.category}
          </span>
          <span className="font-mono text-xs font-medium text-slate-400">{event.eventCode}</span>
        </div>

        <h2 className="text-lg font-bold tracking-tight text-white transition-colors group-hover:text-cyan-200">
          {event.name}
        </h2>

        <dl className="mt-3 space-y-2 text-sm text-slate-300">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-violet-400" aria-hidden="true" />
            <dd className="truncate">{event.venue}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-cyan-400" aria-hidden="true" />
            <dd>{formatEventDateTime(event.dateTime)}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Ticket className="h-4 w-4 shrink-0 text-fuchsia-400" aria-hidden="true" />
            <dd
              className={
                isSoldOut ? 'font-semibold text-rose-400' : 'font-medium text-slate-200'
              }
            >
              {isSoldOut ? '0 seats left' : `${event.seatsAvailable} seats left`}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
        <div>
          <span className="block text-xs font-medium text-slate-400">Price per ticket</span>
          <span className="bg-gradient-to-r from-white to-cyan-200 bg-clip-text text-lg font-bold text-transparent">
            {formatCurrency(event.ticketPrice)}
          </span>
        </div>

        {isAdmin ? (
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-violet-400/30 bg-violet-500/15 px-3 py-1.5 text-xs font-semibold text-violet-200">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Admin view</span>
          </span>
        ) : (
          <button
            type="button"
            disabled={isDisabled}
            onClick={() => onBook(event)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:ring-offset-2 focus:ring-offset-slate-950 ${
              isDisabled
                ? 'cursor-not-allowed border border-white/10 bg-white/[0.04] text-slate-500'
                : 'bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-500 text-white shadow-[0_0_18px_rgba(139,92,246,0.35)] hover:brightness-110'
            }`}
          >
            {buttonLabel}
          </button>
        )}
      </div>
    </article>
  );
}
