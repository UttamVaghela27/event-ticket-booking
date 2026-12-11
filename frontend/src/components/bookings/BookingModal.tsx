import { FormEvent, useEffect, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { EventItem } from '../../types/event.types';
import { validateBookingTickets } from '../../utils/bookingValidation';
import { formatCurrency } from '../../utils/formatters';

interface BookingModalProps {
  event: EventItem | null;
  isOpen: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (eventId: number, tickets: number) => Promise<void> | void;
}

/**
 * Accessible dark-glass modal for choosing ticket quantity and previewing live total price.
 */
export function BookingModal({
  event,
  isOpen,
  isSubmitting,
  onClose,
  onConfirm,
}: BookingModalProps) {
  if (!isOpen || !event) {
    return null;
  }

  return (
    <BookingModalDialog
      key={event.id}
      event={event}
      isSubmitting={isSubmitting}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );
}

function BookingModalDialog({
  event,
  isSubmitting,
  onClose,
  onConfirm,
}: {
  event: EventItem;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (eventId: number, tickets: number) => Promise<void> | void;
}) {
  const [ticketInput, setTicketInput] = useState('1');

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSubmitting, onClose]);

  const { value: validTickets, error } = validateBookingTickets(
    ticketInput,
    event.seatsAvailable,
  );
  const totalPrice = validTickets !== null ? validTickets * event.ticketPrice : 0;

  function adjustTickets(delta: number) {
    const current = validTickets ?? 1;
    const next = Math.min(event.seatsAvailable, Math.max(1, current + delta));
    setTicketInput(String(next));
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (validTickets === null || isSubmitting) {
      return;
    }
    await onConfirm(event.id, validTickets);
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-modal-title"
        className="w-full max-w-md rounded-2xl border border-white/15 bg-slate-900/95 p-6 shadow-[0_12px_48px_rgba(0,0,0,0.75)] backdrop-blur-xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="text-xs font-semibold tracking-widest text-cyan-300 uppercase">
              Reserve Seats
            </span>
            <h2 id="booking-modal-title" className="mt-0.5 text-xl font-bold text-white">
              {event.name}
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              {event.venue} &middot; {event.seatsAvailable} seats available
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close booking dialog"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-cyan-400"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
          <div>
            <label htmlFor="booking-tickets" className="block text-sm font-medium text-slate-200">
              Number of tickets
            </label>
            <div className="mt-2 flex items-center gap-2">
              <button
                type="button"
                aria-label="Decrease tickets"
                disabled={isSubmitting || (validTickets !== null && validTickets <= 1)}
                onClick={() => adjustTickets(-1)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] text-slate-200 transition hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-cyan-400 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>

              <input
                id="booking-tickets"
                type="text"
                inputMode="numeric"
                value={ticketInput}
                onChange={(e) => setTicketInput(e.target.value)}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'booking-tickets-error' : undefined}
                className="h-10 w-full rounded-xl border border-white/15 bg-slate-950/90 px-3 text-center text-base font-semibold text-white focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/25"
              />

              <button
                type="button"
                aria-label="Increase tickets"
                disabled={
                  isSubmitting ||
                  (validTickets !== null && validTickets >= event.seatsAvailable)
                }
                onClick={() => adjustTickets(1)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] text-slate-200 transition hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-cyan-400 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            {error && (
              <p id="booking-tickets-error" className="mt-1.5 text-xs font-medium text-rose-400">
                {error}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
            <div className="flex items-center justify-between text-sm text-slate-300">
              <span>Price per ticket</span>
              <span>{formatCurrency(event.ticketPrice)}</span>
            </div>
            <div className="mt-2 flex items-center justify-between border-t border-white/10 pt-2 text-base font-bold text-white">
              <span>Total price</span>
              <span
                data-testid="booking-total-price"
                className="bg-gradient-to-r from-violet-300 to-cyan-300 bg-clip-text text-transparent"
              >
                {formatCurrency(totalPrice)}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-cyan-400"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={Boolean(error) || isSubmitting}
              className="rounded-xl bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-500 px-5 py-2 text-sm font-semibold text-white shadow-[0_0_20px_rgba(139,92,246,0.35)] transition hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:ring-offset-2 focus:ring-offset-slate-950 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? 'Booking...' : 'Confirm booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
