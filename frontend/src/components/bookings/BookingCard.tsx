import { Calendar, ChevronRight, MapPin, Ticket } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { BookingWithEvent } from '../../types/booking.types';
import { canCancelBooking } from '../../utils/bookingValidation';
import { formatCurrency, formatEventDateTime } from '../../utils/formatters';

interface BookingCardProps {
  booking: BookingWithEvent;
  now: Date;
  onRequestCancel: (booking: BookingWithEvent) => void;
}

/**
 * Glassmorphism reservation card linking to the full QR Ticket Details page.
 */
export function BookingCard({ booking, now, onRequestCancel }: BookingCardProps) {
  const navigate = useNavigate();
  const isConfirmed = booking.status === 'CONFIRMED';
  const cancellable = canCancelBooking(booking, now);

  return (
    <article
      onClick={() => navigate(`/tickets/${booking.id}`)}
      className="group cursor-pointer rounded-2xl border border-white/10 bg-white/[0.04] p-5 shadow-[0_8px_32px_rgba(0,0,0,0.4)] backdrop-blur-xl transition hover:border-violet-400/40 hover:shadow-[0_0_24px_rgba(139,92,246,0.2)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-semibold text-slate-400">
              {booking.event.eventCode}
            </span>
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                isConfirmed
                  ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-rose-500/40 bg-rose-500/15 text-rose-300'
              }`}
            >
              {isConfirmed ? 'Confirmed' : 'Cancelled'}
            </span>
          </div>
          <Link
            to={`/tickets/${booking.id}`}
            onClick={(e) => e.stopPropagation()}
            className="mt-1 inline-flex items-center gap-1 text-lg font-bold text-white transition group-hover:text-cyan-200 focus:outline-none focus:underline"
          >
            <span>{booking.event.name}</span>
            <ChevronRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-cyan-300" aria-hidden="true" />
          </Link>
        </div>

        <div className="text-right">
          <span className="block text-xs font-medium text-slate-400">Total paid</span>
          <span className="bg-gradient-to-r from-white to-cyan-200 bg-clip-text text-lg font-bold text-transparent">
            {formatCurrency(booking.totalPrice)}
          </span>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2 border-t border-white/10 pt-4 text-sm text-slate-300 sm:grid-cols-3">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 shrink-0 text-violet-400" aria-hidden="true" />
          <span className="truncate">{booking.event.venue}</span>
        </div>
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 shrink-0 text-cyan-400" aria-hidden="true" />
          <span>{formatEventDateTime(booking.event.dateTime)}</span>
        </div>
        <div className="flex items-center gap-2">
          <Ticket className="h-4 w-4 shrink-0 text-fuchsia-400" aria-hidden="true" />
          <span>
            {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
          </span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3 text-xs text-slate-400">
        <span>Booked on {formatEventDateTime(booking.bookedAt)}</span>

        <div className="flex items-center gap-3">
          <Link
            to={`/tickets/${booking.id}`}
            onClick={(e) => e.stopPropagation()}
            className="font-semibold text-cyan-300 hover:text-cyan-200 focus:outline-none focus:underline"
          >
            View ticket
          </Link>

          {cancellable && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onRequestCancel(booking);
              }}
              className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-1.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 focus:outline-none focus:ring-2 focus:ring-rose-400"
            >
              Cancel
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
