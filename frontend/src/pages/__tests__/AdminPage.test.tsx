import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { eventsApi } from '../../api/events.api';
import { ToastProvider } from '../../context/ToastContext';
import { EventItem } from '../../types/event.types';
import { AdminPage } from '../AdminPage';

vi.mock('../../api/events.api', () => ({
  eventsApi: {
    listUpcoming: vi.fn(),
    search: vi.fn(),
    listAllForAdmin: vi.fn(),
    createEvent: vi.fn(),
    updateEvent: vi.fn(),
    deleteEvent: vi.fn(),
    addSeats: vi.fn(),
  },
}));

const sampleEvents: EventItem[] = [
  {
    id: 1,
    eventCode: 'CONC-101',
    name: 'Indie Night Live',
    venue: 'Grand Hall',
    category: 'concert',
    dateTime: '2026-08-10T20:00:00.000Z',
    ticketPrice: 49.99,
    seatsAvailable: 120,
  },
];

function renderAdminPage() {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <AdminPage />
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('AdminPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders events and validates Add Event form fields and inline 409 error', async () => {
    const user = userEvent.setup();
    vi.mocked(eventsApi.listAllForAdmin)
      .mockResolvedValueOnce(sampleEvents)
      .mockResolvedValueOnce([
        ...sampleEvents,
        {
          id: 2,
          eventCode: 'CONF-200',
          name: 'Dev Conf',
          venue: 'Tech Hub',
          category: 'conference',
          dateTime: '2026-09-01T10:00:00.000Z',
          ticketPrice: 99,
          seatsAvailable: 250,
        },
      ]);

    renderAdminPage();

    expect(await screen.findAllByText('CONC-101')).not.toHaveLength(0);

    await user.click(screen.getByRole('button', { name: /add event/i }));
    const dialog = screen.getByRole('dialog');

    // Submit empty form -> validation errors, no API call
    await user.click(within(dialog).getByRole('button', { name: /create event/i }));
    expect(within(dialog).getByText(/eventCode is required/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/name is required/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/venue is required/i)).toBeInTheDocument();
    expect(eventsApi.createEvent).not.toHaveBeenCalled();

    // Fill invalid negative price and fractional seats
    await user.type(within(dialog).getByLabelText(/event code/i), 'CONF-200');
    await user.type(within(dialog).getByLabelText(/^name$/i), 'Dev Conf');
    await user.type(within(dialog).getByLabelText(/venue/i), 'Tech Hub');
    await user.selectOptions(within(dialog).getByLabelText(/category/i), 'conference');
    await user.type(within(dialog).getByLabelText(/date & time/i), '2026-09-01T10:00');
    await user.clear(within(dialog).getByLabelText(/ticket price/i));
    await user.type(within(dialog).getByLabelText(/ticket price/i), '-5');
    await user.clear(within(dialog).getByLabelText(/seats available/i));
    await user.type(within(dialog).getByLabelText(/seats available/i), '10.5');

    await user.click(within(dialog).getByRole('button', { name: /create event/i }));
    expect(within(dialog).getByText(/price must be >= 0/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/whole number >= 0/i)).toBeInTheDocument();
    expect(eventsApi.createEvent).not.toHaveBeenCalled();

    // Fix inputs, test 409 API error inline inside form
    await user.clear(within(dialog).getByLabelText(/ticket price/i));
    await user.type(within(dialog).getByLabelText(/ticket price/i), '99');
    await user.clear(within(dialog).getByLabelText(/seats available/i));
    await user.type(within(dialog).getByLabelText(/seats available/i), '250');

    vi.mocked(eventsApi.createEvent).mockRejectedValueOnce(
      new Error('Event with eventCode "CONF-200" already exists'),
    );
    await user.click(within(dialog).getByRole('button', { name: /create event/i }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      /already exists/i,
    );

    // Retry and succeed
    vi.mocked(eventsApi.createEvent).mockResolvedValueOnce({
      id: 2,
      eventCode: 'CONF-200',
      name: 'Dev Conf',
      venue: 'Tech Hub',
      category: 'conference',
      dateTime: '2026-09-01T10:00:00.000Z',
      ticketPrice: 99,
      seatsAvailable: 250,
    });
    await user.click(within(dialog).getByRole('button', { name: /create event/i }));

    await waitFor(() => {
      expect(eventsApi.createEvent).toHaveBeenCalledTimes(2);
    });
    expect(await screen.findByText(/event created/i)).toBeInTheDocument();
  }, 10000);

  it('opens prefilled Edit modal and updates event', async () => {
    const user = userEvent.setup();
    vi.mocked(eventsApi.listAllForAdmin).mockResolvedValue(sampleEvents);
    vi.mocked(eventsApi.updateEvent).mockResolvedValue({
      ...sampleEvents[0],
      name: 'Indie Night Deluxe',
    });

    renderAdminPage();

    const editButtons = await screen.findAllByRole('button', { name: /edit/i });
    await user.click(editButtons[0]);

    const dialog = screen.getByRole('dialog');
    const nameInput = within(dialog).getByLabelText(/^name$/i) as HTMLInputElement;
    expect(nameInput.value).toBe('Indie Night Live');

    await user.clear(nameInput);
    await user.type(nameInput, 'Indie Night Deluxe');
    await user.click(within(dialog).getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(eventsApi.updateEvent).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ name: 'Indie Night Deluxe' }),
      );
    });
    expect(await screen.findByText(/event updated/i)).toBeInTheDocument();
  });

  it('opens Delete confirmation dialog and displays 409 error when event has bookings', async () => {
    const user = userEvent.setup();
    vi.mocked(eventsApi.listAllForAdmin).mockResolvedValue(sampleEvents);
    vi.mocked(eventsApi.deleteEvent)
      .mockRejectedValueOnce(new Error('Cannot delete event that has existing bookings'))
      .mockResolvedValueOnce(undefined);

    renderAdminPage();

    const deleteButtons = await screen.findAllByRole('button', { name: /delete/i });
    await user.click(deleteButtons[0]);

    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /confirm delete/i }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(/existing bookings/i);

    await user.click(within(dialog).getByRole('button', { name: /confirm delete/i }));
    await waitFor(() => {
      expect(eventsApi.deleteEvent).toHaveBeenCalledWith(1);
    });
    expect(await screen.findByText(/event deleted/i)).toBeInTheDocument();
  });

  it('validates Add seats whole number >= 1 and refreshes events on success', async () => {
    const user = userEvent.setup();
    vi.mocked(eventsApi.listAllForAdmin)
      .mockResolvedValueOnce(sampleEvents)
      .mockResolvedValueOnce([{ ...sampleEvents[0], seatsAvailable: 170 }]);
    vi.mocked(eventsApi.addSeats).mockResolvedValue({
      ...sampleEvents[0],
      seatsAvailable: 170,
    });

    renderAdminPage();

    const addSeatsButtons = await screen.findAllByRole('button', { name: /add seats/i });
    await user.click(addSeatsButtons[0]);

    const dialog = screen.getByRole('dialog');
    const seatsInput = within(dialog).getByLabelText(/seats to add/i);

    await user.clear(seatsInput);
    await user.type(seatsInput, '0');
    expect(within(dialog).getByText(/whole number >= 1/i)).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: /confirm add seats/i })).toBeDisabled();
    expect(eventsApi.addSeats).not.toHaveBeenCalled();

    await user.clear(seatsInput);
    await user.type(seatsInput, '50');
    await user.click(within(dialog).getByRole('button', { name: /confirm add seats/i }));

    await waitFor(() => {
      expect(eventsApi.addSeats).toHaveBeenCalledWith(1, 50);
    });
    expect(await screen.findByText(/added 50 seats/i)).toBeInTheDocument();
  });

  it('renders Attendees links pointing to /admin/events/:id/attendees', async () => {
    vi.mocked(eventsApi.listAllForAdmin).mockResolvedValue(sampleEvents);
    renderAdminPage();

    const attendeesLinks = await screen.findAllByRole('link', { name: /attendees/i });
    expect(attendeesLinks[0]).toHaveAttribute('href', '/admin/events/1/attendees');
  });
});
