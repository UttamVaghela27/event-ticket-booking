import { FormEvent, useEffect, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { EventItem } from '../../types/event.types';
import { formatCurrency } from '../../utils/formatters';

interface BookingModalProps {
  event: EventItem | null;
  isOpen: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (eventId: number, tickets: number) => Promise<void> | void;
}

function validateTickets(raw: string, maxSeats: number): { value: number | null; error: string | null } {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) {
    return {
      value: null,
      error: `Enter a whole number between 1 and ${maxSeats}`,
    };
  }

  const num = Number(trimmed);
  if (num < 1) {
    return {
      value: null,
      error: `Enter a whole number between 1 and ${maxSeats}`,
    };
  }

  if (num > maxSeats) {
    return {
      value: null,
      error: `Cannot exceed ${maxSeats} available seats`,
    };
  }

  return { value: num, error: null };
}

/**
 * Accessible modal for choosing ticket quantity, previewing live total price, and confirming booking.
 */
export function BookingModal({
  event,
  isOpen,
  isSubmitting,
  onClose,
  onConfirm,
}: BookingModalProps) {
  const [ticketInput, setTicketInput] = useState('1');

  useEffect(() => {
    if (isOpen) {
      setTicketInput('1');
    }
  }, [isOpen, event?.id]);

  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen || !event) {
    return null;
  }

  const { value: validTickets, error } = validateTickets(ticketInput, event.seatsAvailable);
  const totalPrice = validTickets !== null ? validTickets * event.ticketPrice : 0;

  function adjustTickets(delta: number) {
    const current = validTickets ?? 1;
    const next = Math.min(event!.seatsAvailable, Math.max(1, current + delta));
    setTicketInput(String(next));
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (validTickets === null || isSubmitting) {
      return;
    }
    await onConfirm(event!.id, validTickets);
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-modal-title"
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="text-xs font-semibold tracking-wide text-indigo-600 uppercase">
              Book Tickets
            </span>
            <h2 id="booking-modal-title" className="mt-0.5 text-xl font-bold text-slate-900">
              {event.name}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {event.venue} &middot; {event.seatsAvailable} seats available
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close booking dialog"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
          <div>
            <label htmlFor="booking-tickets" className="block text-sm font-medium text-slate-700">
              Number of tickets
            </label>
            <div className="mt-2 flex items-center gap-2">
              <button
                type="button"
                aria-label="Decrease tickets"
                disabled={isSubmitting || (validTickets !== null && validTickets <= 1)}
                onClick={() => adjustTickets(-1)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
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
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-center text-base font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />

              <button
                type="button"
                aria-label="Increase tickets"
                disabled={
                  isSubmitting ||
                  (validTickets !== null && validTickets >= event.seatsAvailable)
                }
                onClick={() => adjustTickets(1)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            {error && (
              <p id="booking-tickets-error" className="mt-1.5 text-xs font-medium text-rose-600">
                {error}
              </p>
            )}
          </div>

          <div className="rounded-xl bg-slate-50 p-4">
            <div className="flex items-center justify-between text-sm text-slate-600">
              <span>Price per ticket</span>
              <span>{formatCurrency(event.ticketPrice)}</span>
            </div>
            <div className="mt-2 flex items-center justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
              <span>Total price</span>
              <span data-testid="booking-total-price">{formatCurrency(totalPrice)}</span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={Boolean(error) || isSubmitting}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? 'Booking...' : 'Confirm booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
