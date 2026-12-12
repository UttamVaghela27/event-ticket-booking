import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Plus, RefreshCw } from 'lucide-react';
import { getApiErrorMessage } from '../api/client';
import { eventsApi } from '../api/events.api';
import { AddSeatsModal } from '../components/admin/AddSeatsModal';
import { AdminEventsTable } from '../components/admin/AdminEventsTable';
import { AdminSubNav } from '../components/admin/AdminSubNav';
import { EventFormModal } from '../components/admin/EventFormModal';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { useToast } from '../context/ToastContext';
import { EventItem, EventMutationPayload } from '../types/event.types';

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
          <h1 className="bg-gradient-to-r from-white via-violet-100 to-cyan-200 bg-clip-text text-3xl font-bold tracking-tight text-transparent">
            Admin Events
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Create, edit, delete events, and manage seat inventory.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-500 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_0_20px_rgba(139,92,246,0.35)] transition hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:ring-offset-2 focus:ring-offset-slate-950"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add event</span>
        </button>
      </div>

      <AdminSubNav />

      {isLoading ? (
        <div aria-label="Loading admin events" className="space-y-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-16 animate-pulse rounded-xl border border-white/10 bg-white/[0.04]"
            />
          ))}
        </div>
      ) : errorMessage ? (
        <section
          role="alert"
          className="flex flex-col items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/10 px-6 py-12 text-center backdrop-blur-xl"
        >
          <AlertCircle className="h-10 w-10 text-rose-400" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-semibold text-white">Unable to load events</h2>
          <p className="mt-1 text-sm text-rose-200">{errorMessage}</p>
          <button
            type="button"
            onClick={() => void fetchEvents()}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 px-4 py-2 text-sm font-semibold text-white hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-rose-400"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Try again</span>
          </button>
        </section>
      ) : events.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-white/15 bg-white/[0.03] px-6 py-16 text-center backdrop-blur-xl">
          <p className="text-base font-semibold text-white">No events created yet</p>
          <p className="mt-1 text-sm text-slate-400">Click &ldquo;Add event&rdquo; to create one.</p>
        </section>
      ) : (
        <AdminEventsTable
          events={events}
          onEdit={openEditModal}
          onAddSeats={setSeatsEvent}
          onDelete={(event) => {
            setDeleteError(null);
            setDeletingEvent(event);
          }}
        />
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
