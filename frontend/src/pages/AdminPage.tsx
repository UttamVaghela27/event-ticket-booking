import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Pencil, Plus, PlusCircle, RefreshCw, Trash2 } from 'lucide-react';
import { getApiErrorMessage } from '../api/client';
import { eventsApi } from '../api/events.api';
import { AddSeatsModal } from '../components/admin/AddSeatsModal';
import { EventFormModal } from '../components/admin/EventFormModal';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { useToast } from '../context/ToastContext';
import { EventItem, EventMutationPayload } from '../types/event.types';
import {
  formatCurrency,
  formatEventDateTime,
  getCategoryBadgeClass,
} from '../utils/formatters';

/**
 * Admin console for managing events (create, edit, delete, and add seats).
 */
export function AdminPage() {
  const { showToast } = useToast();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [formApiError, setFormApiError] = useState<string | null>(null);
  const [isFormSubmitting, setIsFormSubmitting] = useState(false);

  const [deletingEvent, setDeletingEvent] = useState<EventItem | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [seatsEvent, setSeatsEvent] = useState<EventItem | null>(null);
  const [isAddingSeats, setIsAddingSeats] = useState(false);

  const fetchEvents = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await eventsApi.listAllForAdmin();
      setEvents(Array.isArray(data) ? data : []);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Failed to load events'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchEvents();
  }, [fetchEvents]);

  function openAddModal() {
    setEditingEvent(null);
    setFormApiError(null);
    setFormOpen(true);
  }

  function openEditModal(event: EventItem) {
    setEditingEvent(event);
    setFormApiError(null);
    setFormOpen(true);
  }

  async function handleFormSubmit(payload: EventMutationPayload) {
    setIsFormSubmitting(true);
    setFormApiError(null);
    try {
      if (editingEvent) {
        await eventsApi.updateEvent(editingEvent.id, payload);
        showToast(`Event updated: ${payload.name}`, 'success');
      } else {
        await eventsApi.createEvent(payload);
        showToast(`Event created: ${payload.name}`, 'success');
      }
      setFormOpen(false);
      setEditingEvent(null);
      await fetchEvents();
    } catch (error) {
      const msg = getApiErrorMessage(error, 'Failed to save event');
      setFormApiError(msg);
      showToast(msg, 'error');
    } finally {
      setIsFormSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deletingEvent) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await eventsApi.deleteEvent(deletingEvent.id);
      showToast(`Event deleted: ${deletingEvent.name}`, 'success');
      setDeletingEvent(null);
      await fetchEvents();
    } catch (error) {
      const msg = getApiErrorMessage(error, 'Failed to delete event');
      setDeleteError(msg);
      showToast(msg, 'error');
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleAddSeats(eventId: number, seats: number) {
    setIsAddingSeats(true);
    try {
      await eventsApi.addSeats(eventId, seats);
      showToast(`Added ${seats} seats`, 'success');
      setSeatsEvent(null);
      await fetchEvents();
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Failed to add seats'), 'error');
    } finally {
      setIsAddingSeats(false);
    }
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Admin Events</h1>
          <p className="mt-1 text-sm text-slate-600">
            Create, edit, delete events, and manage seat inventory.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add event</span>
        </button>
      </div>

      {isLoading ? (
        <div aria-label="Loading admin events" className="space-y-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-16 animate-pulse rounded-xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : errorMessage ? (
        <section
          role="alert"
          className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 px-6 py-12 text-center"
        >
          <AlertCircle className="h-10 w-10 text-rose-600" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-semibold text-rose-900">Unable to load events</h2>
          <p className="mt-1 text-sm text-rose-700">{errorMessage}</p>
          <button
            type="button"
            onClick={() => void fetchEvents()}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 focus:outline-none focus:ring-2 focus:ring-rose-500"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Try again</span>
          </button>
        </section>
      ) : events.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <p className="text-base font-semibold text-slate-800">No events created yet</p>
          <p className="mt-1 text-sm text-slate-500">Click &ldquo;Add event&rdquo; to create one.</p>
        </section>
      ) : (
        <>
          {/* Desktop table */}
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
                          onClick={() => openEditModal(event)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setSeatsEvent(event)}
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Add seats</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteError(null);
                            setDeletingEvent(event);
                          }}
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

          {/* Mobile cards */}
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
                <p className="mt-1 text-xs text-slate-500">
                  {formatEventDateTime(event.dateTime)}
                </p>
                <div className="mt-3 flex items-center justify-between text-sm font-semibold text-slate-900">
                  <span>{formatCurrency(event.ticketPrice)}</span>
                  <span>{event.seatsAvailable} seats left</span>
                </div>
                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => openEditModal(event)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setSeatsEvent(event)}
                    className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700"
                  >
                    Add seats
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteError(null);
                      setDeletingEvent(event);
                    }}
                    className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700"
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      <EventFormModal
        isOpen={formOpen}
        initialEvent={editingEvent}
        isSubmitting={isFormSubmitting}
        apiError={formApiError}
        onClose={() => {
          setFormOpen(false);
          setEditingEvent(null);
        }}
        onSubmit={handleFormSubmit}
      />

      <AddSeatsModal
        event={seatsEvent}
        isSubmitting={isAddingSeats}
        onClose={() => setSeatsEvent(null)}
        onConfirm={handleAddSeats}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingEvent)}
        title="Delete event?"
        description={
          deletingEvent
            ? `Are you sure you want to permanently delete "${deletingEvent.name}" (${deletingEvent.eventCode})?`
            : ''
        }
        confirmLabel="Confirm delete"
        cancelLabel="Keep event"
        isSubmitting={isDeleting}
        errorMessage={deleteError}
        onConfirm={handleConfirmDelete}
        onClose={() => {
          setDeletingEvent(null);
          setDeleteError(null);
        }}
      />
    </main>
  );
}
