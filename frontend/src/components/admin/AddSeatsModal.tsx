import { FormEvent, useState } from 'react';
import { X } from 'lucide-react';
import { EventItem } from '../../types/event.types';
import { validateAddSeatsInput } from '../../utils/eventValidation';

interface AddSeatsModalProps {
  event: EventItem | null;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (eventId: number, seats: number) => Promise<void> | void;
}

/**
 * Dark-glass dialog allowing an ADMIN to add a whole number (>= 1) of seats to an event.
 */
export function AddSeatsModal({
  event,
  isSubmitting,
  onClose,
  onConfirm,
}: AddSeatsModalProps) {
  if (!event) {
    return null;
  }

  return (
    <AddSeatsDialog
      key={event.id}
      event={event}
      isSubmitting={isSubmitting}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );
}

function AddSeatsDialog({
  event,
  isSubmitting,
  onClose,
  onConfirm,
}: {
  event: EventItem;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (eventId: number, seats: number) => Promise<void> | void;
}) {
  const [seatsInput, setSeatsInput] = useState('10');
  const { value: validSeats, error } = validateAddSeatsInput(seatsInput);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (validSeats === null || isSubmitting) return;
    await onConfirm(event.id, validSeats);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-seats-title"
        className="w-full max-w-sm rounded-2xl border border-white/15 bg-slate-900/95 p-6 shadow-[0_12px_48px_rgba(0,0,0,0.75)] backdrop-blur-xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="add-seats-title" className="text-lg font-bold text-white">
              Add seats
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              {event.name} &middot; currently {event.seatsAvailable} seats
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close add seats dialog"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-cyan-400"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <div>
            <label htmlFor="add-seats-input" className="block text-sm font-medium text-slate-200">
              Seats to add
            </label>
            <input
              id="add-seats-input"
              type="text"
              inputMode="numeric"
              value={seatsInput}
              onChange={(e) => setSeatsInput(e.target.value)}
              aria-invalid={Boolean(error)}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-slate-950/90 px-3 py-2 text-sm font-semibold text-white focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/25"
            />
            {error && <p className="mt-1 text-xs font-medium text-rose-400">{error}</p>}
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
              className="rounded-xl bg-gradient-to-r from-violet-500 to-cyan-500 px-4 py-2 text-sm font-semibold text-white shadow-[0_0_16px_rgba(6,182,212,0.3)] transition hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? 'Adding...' : 'Confirm add seats'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
