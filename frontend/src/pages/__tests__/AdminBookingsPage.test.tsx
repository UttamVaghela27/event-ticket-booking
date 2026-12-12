import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { adminApi } from '../../api/admin.api';
import { eventsApi } from '../../api/events.api';
import { ToastProvider } from '../../context/ToastContext';
import { AdminBookingsPage } from '../AdminBookingsPage';

vi.mock('../../api/admin.api', () => ({
  adminApi: {
    getStats: vi.fn(),
    listUsers: vi.fn(),
    getUserDetail: vi.fn(),
    listBookings: vi.fn(),
    getEventAttendees: vi.fn(),
  },
}));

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

function renderBookingsPage() {
  return render(
    <MemoryRouter initialEntries={['/admin/bookings']}>
      <ToastProvider>
        <AdminBookingsPage />
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('AdminBookingsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(eventsApi.listAllForAdmin).mockResolvedValue([
      {
        id: 1,
        eventCode: 'EVT-101',
        name: 'Synthwave Live',
        venue: 'Main Arena',
        category: 'concert',
        dateTime: '2026-08-10T19:00:00.000Z',
        ticketPrice: 50,
        seatsAvailable: 90,
      },
      {
        id: 2,
        eventCode: 'EVT-102',
        name: 'Cloud Summit',
        venue: 'Tech Hall',
        category: 'conference',
        dateTime: '2026-09-12T10:00:00.000Z',
        ticketPrice: 150,
        seatsAvailable: 100,
      },
    ]);
  });

  it('renders paginated bookings with user, event, status, and checked-in badges', async () => {
    vi.mocked(adminApi.listBookings).mockResolvedValue({
      bookings: [
        {
          id: 501,
          tickets: 2,
          totalPrice: 100,
          bookedAt: '2026-07-01T14:00:00.000Z',
          status: 'CONFIRMED',
          checkedInAt: '2026-07-02T18:30:00.000Z',
          user: { id: 10, name: 'Alex Rivera', email: 'alex@example.com' },
          event: {
            id: 1,
            eventCode: 'EVT-101',
            name: 'Synthwave Live',
            venue: 'Main Arena',
            category: 'concert',
            dateTime: '2026-08-10T19:00:00.000Z',
          },
        },
      ],
      pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
    });

    renderBookingsPage();

    expect(await screen.findAllByText('Alex Rivera')).not.toHaveLength(0);
    expect(screen.getAllByText('Synthwave Live').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$100.00').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Confirmed').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Checked in').length).toBeGreaterThan(0);
  });

  it('filters by event and status, resets filters on Clear click, and paginates', async () => {
    const user = userEvent.setup();
    vi.mocked(adminApi.listBookings).mockResolvedValue({
      bookings: [
        {
          id: 502,
          tickets: 1,
          totalPrice: 50,
          bookedAt: '2026-07-01T14:00:00.000Z',
          status: 'CONFIRMED',
          checkedInAt: null,
          user: { id: 10, name: 'Alex Rivera', email: 'alex@example.com' },
          event: {
            id: 1,
            eventCode: 'EVT-101',
            name: 'Synthwave Live',
            venue: 'Main Arena',
            category: 'concert',
            dateTime: '2026-08-10T19:00:00.000Z',
          },
        },
      ],
      pagination: { page: 1, limit: 10, total: 20, totalPages: 2 },
    });

    renderBookingsPage();

    await waitFor(() => {
      expect(adminApi.listBookings).toHaveBeenCalledWith({
        eventId: undefined,
        status: '',
        page: 1,
        limit: 10,
      });
    });

    const eventSelect = await screen.findByLabelText(/filter by event/i);
    await waitFor(() => {
      expect(screen.getByRole('option', { name: /synthwave live/i })).toBeInTheDocument();
    });
    await user.selectOptions(eventSelect, '1');

    await waitFor(() => {
      expect(adminApi.listBookings).toHaveBeenLastCalledWith({
        eventId: 1,
        status: '',
        page: 1,
        limit: 10,
      });
    });

    const statusSelect = screen.getByLabelText(/filter by status/i);
    await user.selectOptions(statusSelect, 'CANCELLED');

    await waitFor(() => {
      expect(adminApi.listBookings).toHaveBeenLastCalledWith({
        eventId: 1,
        status: 'CANCELLED',
        page: 1,
        limit: 10,
      });
    });

    await user.click(screen.getByRole('button', { name: /next/i }));
    await waitFor(() => {
      expect(adminApi.listBookings).toHaveBeenLastCalledWith({
        eventId: 1,
        status: 'CANCELLED',
        page: 2,
        limit: 10,
      });
    });

    await user.click(screen.getByRole('button', { name: /clear/i }));
    await waitFor(() => {
      expect(adminApi.listBookings).toHaveBeenLastCalledWith({
        eventId: undefined,
        status: '',
        page: 1,
        limit: 10,
      });
    });
  });
});
