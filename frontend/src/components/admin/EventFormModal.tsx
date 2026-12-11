import { FormEvent, useState } from 'react';
import { X } from 'lucide-react';
import { EVENT_CATEGORIES, EventCategory, EventItem, EventMutationPayload } from '../../types/event.types';
import {
  EventFormErrors,
  EventFormValues,
  toDateTimeLocalValue,
  validateEventForm,
} from '../../utils/eventValidation';

interface EventFormModalProps {
  isOpen: boolean;
  initialEvent: EventItem | null;
  isSubmitting: boolean;
  apiError: string | null;
  onClose: () => void;
  onSubmit: (payload: EventMutationPayload) => Promise<void> | void;
}

function getInitialValues(event: EventItem | null): EventFormValues {
  if (!event) {
    return {
      eventCode: '',
      name: '',
      venue: '',
      category: 'concert',
      dateTime: '',
      ticketPrice: '0',
      seatsAvailable: '0',
    };
  }

  return {
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    category: event.category,
    dateTime: toDateTimeLocalValue(event.dateTime),
    ticketPrice: String(event.ticketPrice),
    seatsAvailable: String(event.seatsAvailable),
  };
}

/**
 * Modal form for creating or editing an event with client-side validation and inline API error display.
 */
export function EventFormModal({
  isOpen,
  initialEvent,
  isSubmitting,
  apiError,
  onClose,
  onSubmit,
}: EventFormModalProps) {
  if (!isOpen) {
    return null;
  }

  return (
    <EventFormDialog
      key={initialEvent?.id ?? 'new'}
      initialEvent={initialEvent}
      isSubmitting={isSubmitting}
      apiError={apiError}
      onClose={onClose}
      onSubmit={onSubmit}
    />
  );
}

function EventFormDialog({
  initialEvent,
  isSubmitting,
  apiError,
  onClose,
  onSubmit,
}: Omit<EventFormModalProps, 'isOpen'>) {
  const isEditing = Boolean(initialEvent);
  const [values, setValues] = useState<EventFormValues>(() => getInitialValues(initialEvent));
  const [errors, setErrors] = useState<EventFormErrors>({});

  function updateField<K extends keyof EventFormValues>(key: K, value: EventFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const validationErrors = validateEventForm(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    await onSubmit({
      eventCode: values.eventCode.trim(),
      name: values.name.trim(),
      venue: values.venue.trim(),
      category: values.category,
      dateTime: new Date(values.dateTime).toISOString(),
      ticketPrice: Number(values.ticketPrice),
      seatsAvailable: Number(values.seatsAvailable),
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-form-title"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id="event-form-title" className="text-xl font-bold text-slate-900">
            {isEditing ? 'Edit Event' : 'Add Event'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close event dialog"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {apiError && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
          >
            {apiError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="event-code" className="block text-sm font-medium text-slate-700">
                Event code
              </label>
              <input
                id="event-code"
                type="text"
                value={values.eventCode}
                onChange={(e) => updateField('eventCode', e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              {errors.eventCode && (
                <p className="mt-1 text-xs font-medium text-rose-600">{errors.eventCode}</p>
              )}
            </div>

            <div>
              <label htmlFor="event-category" className="block text-sm font-medium text-slate-700">
                Category
              </label>
              <select
                id="event-category"
                value={values.category}
                onChange={(e) => updateField('category', e.target.value as EventCategory)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm capitalize focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {EVENT_CATEGORIES.map((category) => (
                  <option key={category} value={category} className="capitalize">
                    {category}
                  </option>
                ))}
              </select>
              {errors.category && (
                <p className="mt-1 text-xs font-medium text-rose-600">{errors.category}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="event-name" className="block text-sm font-medium text-slate-700">
              Name
            </label>
            <input
              id="event-name"
              type="text"
              value={values.name}
              onChange={(e) => updateField('name', e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {errors.name && (
              <p className="mt-1 text-xs font-medium text-rose-600">{errors.name}</p>
            )}
          </div>

          <div>
            <label htmlFor="event-venue" className="block text-sm font-medium text-slate-700">
              Venue
            </label>
            <input
              id="event-venue"
              type="text"
              value={values.venue}
              onChange={(e) => updateField('venue', e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {errors.venue && (
              <p className="mt-1 text-xs font-medium text-rose-600">{errors.venue}</p>
            )}
          </div>

          <div>
            <label htmlFor="event-datetime" className="block text-sm font-medium text-slate-700">
              Date &amp; time
            </label>
            <input
              id="event-datetime"
              type="datetime-local"
              value={values.dateTime}
              onChange={(e) => updateField('dateTime', e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {errors.dateTime && (
              <p className="mt-1 text-xs font-medium text-rose-600">{errors.dateTime}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="event-price" className="block text-sm font-medium text-slate-700">
                Ticket price ($)
              </label>
              <input
                id="event-price"
                type="text"
                inputMode="decimal"
                value={values.ticketPrice}
                onChange={(e) => updateField('ticketPrice', e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              {errors.ticketPrice && (
                <p className="mt-1 text-xs font-medium text-rose-600">{errors.ticketPrice}</p>
              )}
            </div>

            <div>
              <label htmlFor="event-seats" className="block text-sm font-medium text-slate-700">
                Seats available
              </label>
              <input
                id="event-seats"
                type="text"
                inputMode="numeric"
                value={values.seatsAvailable}
                onChange={(e) => updateField('seatsAvailable', e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              {errors.seatsAvailable && (
                <p className="mt-1 text-xs font-medium text-rose-600">{errors.seatsAvailable}</p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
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
              disabled={isSubmitting}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-55"
            >
              {isSubmitting ? 'Saving...' : isEditing ? 'Save changes' : 'Create event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
