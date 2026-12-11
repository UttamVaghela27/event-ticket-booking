import { Calendar, MapPin, Ticket } from 'lucide-react';
import { BookingWithEvent } from '../../types/booking.types';
import { canCancelBooking } from '../../utils/bookingValidation';
import { formatCurrency, formatEventDateTime } from '../../utils/formatters';

interface BookingCardProps {
  booking: BookingWithEvent;
  now: Date;
  onRequestCancel: (booking: BookingWithEvent) => void;
}

/**
 * Displays a single reservation with event details, status badge, and optional Cancel trigger.
 */
export function BookingCard({ booking, now, onRequestCancel }: BookingCardProps) {
  const isConfirmed = booking.status === 'CONFIRMED';
  const cancellable = canCancelBooking(booking, now);

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-semibold text-slate-500">
              {booking.event.eventCode}
            </span>
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                isConfirmed
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-rose-200 bg-rose-50 text-rose-700'
              }`}
            >
              {isConfirmed ? 'Confirmed' : 'Cancelled'}
            </span>
          </div>
          <h2 className="mt-1 text-lg font-bold text-slate-900">{booking.event.name}</h2>
        </div>

        <div className="text-right">
          <span className="block text-xs font-medium text-slate-500">Total paid</span>
          <span className="text-lg font-bold text-slate-900">
            {formatCurrency(booking.totalPrice)}
          </span>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2 border-t border-slate-100 pt-4 text-sm text-slate-600 sm:grid-cols-3">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          <span className="truncate">{booking.event.venue}</span>
        </div>
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          <span>{formatEventDateTime(booking.event.dateTime)}</span>
        </div>
        <div className="flex items-center gap-2">
          <Ticket className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          <span>
            {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
          </span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-500">
        <span>Booked on {formatEventDateTime(booking.bookedAt)}</span>

        {cancellable && (
          <button
            type="button"
            onClick={() => onRequestCancel(booking)}
            className="rounded-xl border border-rose-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 focus:outline-none focus:ring-2 focus:ring-rose-500"
          >
            Cancel
          </button>
        )}
      </div>
    </article>
  );
}
