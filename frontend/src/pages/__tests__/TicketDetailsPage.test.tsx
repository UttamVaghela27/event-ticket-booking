import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { bookingsApi } from '../../api/bookings.api';
import { ToastProvider } from '../../context/ToastContext';
import { BookingWithEvent } from '../../types/booking.types';
import { TicketDetailsPage } from '../TicketDetailsPage';

vi.mock('../../api/bookings.api', () => ({
  bookingsApi: {
    bookEvent: vi.fn(),
    getMyBookings: vi.fn(),
    getBookingById: vi.fn(),
    cancelBooking: vi.fn(),
  },
}));

vi.mock('qrcode.react', () => ({
  QRCodeCanvas: ({ value }: { value: string }) => (
    <canvas data-testid="ticket-qr-code" data-token={value} />
  ),
}));

const FIXED_NOW = new Date('2026-06-01T12:00:00.000Z');

const confirmedBooking: BookingWithEvent = {
  id: 55,
  userId: 1,
  eventId: 10,
  tickets: 2,
  totalPrice: 120,
  bookedAt: '2026-06-01T10:00:00.000Z',
  status: 'CONFIRMED',
  ticketToken: '11111111-2222-4333-8444-555555555555',
  checkedInAt: null,
  event: {
    eventCode: 'NEON-55',
    name: 'Midnight Synthwave',
    venue: 'Skyline Dome',
    category: 'concert',
    dateTime: '2026-07-15T20:00:00.000Z',
  },
};

function renderTicketDetails(bookingId = '55') {
  return render(
    <MemoryRouter initialEntries={[`/tickets/${bookingId}`]}>
      <ToastProvider>
        <Routes>
          <Route path="/tickets/:id" element={<TicketDetailsPage now={FIXED_NOW} />} />
          <Route path="/my-bookings" element={<div>My Bookings</div>} />
        </Routes>
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('TicketDetailsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders ticket details, QR code, entrance instruction, Download QR, and Cancel for upcoming CONFIRMED booking', async () => {
    vi.mocked(bookingsApi.getBookingById).mockResolvedValue(confirmedBooking);

    renderTicketDetails('55');

    expect(await screen.findByText('Midnight Synthwave')).toBeInTheDocument();
    expect(screen.getByText('Skyline Dome')).toBeInTheDocument();
    expect(screen.getByText('NEON-55')).toBeInTheDocument();
    expect(screen.getByText(/concert/i)).toBeInTheDocument();
    expect(screen.getByText('#55')).toBeInTheDocument();
    expect(screen.getByText('$120.00')).toBeInTheDocument();
    expect(screen.getByText(/show this qr at the entrance/i)).toBeInTheDocument();

    const qr = screen.getByTestId('ticket-qr-code');
    expect(qr).toHaveAttribute('data-token', '11111111-2222-4333-8444-555555555555');
    expect(screen.getByRole('button', { name: /download qr/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^cancel$/i })).toBeInTheDocument();
  });

  it('shows checked-in timestamp and dims QR code when checkedInAt is set', async () => {
    vi.mocked(bookingsApi.getBookingById).mockResolvedValue({
      ...confirmedBooking,
      checkedInAt: '2026-07-15T19:15:00.000Z',
    });

    renderTicketDetails('55');

    expect(await screen.findByText(/checked in at/i)).toBeInTheDocument();
    expect(screen.getByTestId('qr-container')).toHaveClass('opacity-40');
  });

  it('hides QR code, Download QR, and Cancel button for CANCELLED bookings', async () => {
    vi.mocked(bookingsApi.getBookingById).mockResolvedValue({
      ...confirmedBooking,
      status: 'CANCELLED',
      ticketToken: null,
    });

    renderTicketDetails('55');

    expect(await screen.findByText('Midnight Synthwave')).toBeInTheDocument();
    expect(screen.getAllByText(/^cancelled$/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByTestId('ticket-qr-code')).not.toBeInTheDocument();
    expect(screen.queryByText(/show this qr at the entrance/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /download qr/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^cancel$/i })).not.toBeInTheDocument();
  });

  it('allows cancelling an upcoming CONFIRMED booking via confirmation dialog and refreshes state', async () => {
    const user = userEvent.setup();
    vi.mocked(bookingsApi.getBookingById)
      .mockResolvedValueOnce(confirmedBooking)
      .mockResolvedValueOnce({
        ...confirmedBooking,
        status: 'CANCELLED',
        ticketToken: null,
      });
    vi.mocked(bookingsApi.cancelBooking).mockResolvedValue({
      ...confirmedBooking,
      status: 'CANCELLED',
      ticketToken: null,
    });

    renderTicketDetails('55');

    await user.click(await screen.findByRole('button', { name: /^cancel$/i }));
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /confirm cancel/i }));

    await waitFor(() => {
      expect(bookingsApi.cancelBooking).toHaveBeenCalledWith(55);
    });
    expect(await screen.findByText(/booking cancelled/i)).toBeInTheDocument();
    expect(screen.queryByTestId('ticket-qr-code')).not.toBeInTheDocument();
  });
});
