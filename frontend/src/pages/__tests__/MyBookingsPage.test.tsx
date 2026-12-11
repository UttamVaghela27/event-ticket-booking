import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { bookingsApi } from '../../api/bookings.api';
import { ToastProvider } from '../../context/ToastContext';
import { BookingWithEvent } from '../../types/booking.types';
import { MyBookingsPage } from '../MyBookingsPage';

vi.mock('../../api/bookings.api', () => ({
  bookingsApi: {
    bookEvent: vi.fn(),
    getMyBookings: vi.fn(),
    cancelBooking: vi.fn(),
  },
}));

const FIXED_NOW = new Date('2026-06-01T12:00:00.000Z');

const sampleBookings: BookingWithEvent[] = [
  {
    id: 101,
    userId: 1,
    eventId: 10,
    tickets: 2,
    totalPrice: 99.98,
    bookedAt: '2026-06-01T10:00:00.000Z',
    status: 'CONFIRMED',
    ticketToken: 'tok-101',
    checkedInAt: null,
    event: {
      eventCode: 'FUT-10',
      name: 'Summer Jazz Night',
      venue: 'Blue Note Hall',
      dateTime: '2026-07-15T20:00:00.000Z',
    },
  },
  {
    id: 102,
    userId: 1,
    eventId: 11,
    tickets: 1,
    totalPrice: 40,
    bookedAt: '2026-05-20T09:00:00.000Z',
    status: 'CONFIRMED',
    ticketToken: 'tok-102',
    checkedInAt: null,
    event: {
      eventCode: 'PAST-11',
      name: 'Past Tech Meetup',
      venue: 'Hub Center',
      dateTime: '2026-05-25T18:00:00.000Z',
    },
  },
  {
    id: 103,
    userId: 1,
    eventId: 12,
    tickets: 3,
    totalPrice: 180,
    bookedAt: '2026-05-15T14:00:00.000Z',
    status: 'CANCELLED',
    ticketToken: null,
    checkedInAt: null,
    event: {
      eventCode: 'CANC-12',
      name: 'Cancelled Derby',
      venue: 'City Stadium',
      dateTime: '2026-08-01T16:00:00.000Z',
    },
  },
];

function renderMyBookings() {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <MyBookingsPage now={FIXED_NOW} />
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('MyBookingsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders booking details and shows Cancel button only for upcoming CONFIRMED bookings', async () => {
    vi.mocked(bookingsApi.getMyBookings).mockResolvedValue(sampleBookings);

    renderMyBookings();

    expect(await screen.findByText('Summer Jazz Night')).toBeInTheDocument();
    expect(screen.getByText('FUT-10')).toBeInTheDocument();
    expect(screen.getByText('Blue Note Hall')).toBeInTheDocument();
    expect(screen.getByText('$99.98')).toBeInTheDocument();
    expect(screen.getByText('Past Tech Meetup')).toBeInTheDocument();
    expect(screen.getByText('Cancelled Derby')).toBeInTheDocument();

    // Only one Cancel button should be rendered (for booking 101)
    const cancelButtons = screen.getAllByRole('button', { name: /^cancel$/i });
    expect(cancelButtons).toHaveLength(1);
  });

  it('opens confirmation dialog without window.confirm, cancels booking, refreshes list, and shows toast', async () => {
    const user = userEvent.setup();
    const confirmSpy = vi.spyOn(window, 'confirm');

    vi.mocked(bookingsApi.getMyBookings)
      .mockResolvedValueOnce(sampleBookings)
      .mockResolvedValueOnce([
        { ...sampleBookings[0], status: 'CANCELLED' },
        sampleBookings[1],
        sampleBookings[2],
      ]);
    vi.mocked(bookingsApi.cancelBooking).mockResolvedValue({
      ...sampleBookings[0],
      status: 'CANCELLED',
      ticketToken: null,
    });

    renderMyBookings();

    const cancelButton = await screen.findByRole('button', { name: /^cancel$/i });
    await user.click(cancelButton);

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByText(/summer jazz night/i)).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: /confirm cancel/i }));

    await waitFor(() => {
      expect(bookingsApi.cancelBooking).toHaveBeenCalledWith(101);
    });
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(await screen.findByText(/booking cancelled/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^cancel$/i })).not.toBeInTheDocument();
  });

  it('shows error toast when cancel API fails', async () => {
    const user = userEvent.setup();
    vi.mocked(bookingsApi.getMyBookings).mockResolvedValue([sampleBookings[0]]);
    vi.mocked(bookingsApi.cancelBooking).mockRejectedValue(
      new Error('Cannot cancel booking after the event has started'),
    );

    renderMyBookings();

    await user.click(await screen.findByRole('button', { name: /^cancel$/i }));
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /confirm cancel/i }));

    expect(
      await screen.findByText(/cannot cancel booking after the event has started/i),
    ).toBeInTheDocument();
  });

  it('shows empty state with link to events when there are no bookings', async () => {
    vi.mocked(bookingsApi.getMyBookings).mockResolvedValue([]);

    renderMyBookings();

    expect(await screen.findByText(/no bookings yet/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /browse events|explore events/i })).toHaveAttribute(
      'href',
      '/',
    );
  });

  it('shows error state with retry button when fetching bookings fails', async () => {
    const user = userEvent.setup();
    vi.mocked(bookingsApi.getMyBookings)
      .mockRejectedValueOnce(new Error('Server unreachable'))
      .mockResolvedValueOnce([]);

    renderMyBookings();

    expect(await screen.findByRole('alert')).toHaveTextContent(/server unreachable/i);
    await user.click(screen.getByRole('button', { name: /try again/i }));

    expect(await screen.findByText(/no bookings yet/i)).toBeInTheDocument();
  });
});
