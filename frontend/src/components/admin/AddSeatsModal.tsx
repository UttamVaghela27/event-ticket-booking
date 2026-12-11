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
 * Dialog allowing an ADMIN to add a whole number (>= 1) of seats to an event.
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-seats-title"
        className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="add-seats-title" className="text-lg font-bold text-slate-900">
              Add seats
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {event.name} &middot; currently {event.seatsAvailable} seats
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close add seats dialog"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <div>
            <label htmlFor="add-seats-input" className="block text-sm font-medium text-slate-700">
              Seats to add
            </label>
            <input
              id="add-seats-input"
              type="text"
              inputMode="numeric"
              value={seatsInput}
              onChange={(e) => setSeatsInput(e.target.value)}
              aria-invalid={Boolean(error)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {error && <p className="mt-1 text-xs font-medium text-rose-600">{error}</p>}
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
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? 'Adding...' : 'Confirm add seats'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
