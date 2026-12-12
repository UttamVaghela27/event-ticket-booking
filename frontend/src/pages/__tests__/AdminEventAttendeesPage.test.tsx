import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { adminApi } from '../../api/admin.api';
import { ToastProvider } from '../../context/ToastContext';
import { AdminEventAttendeesPage } from '../AdminEventAttendeesPage';

vi.mock('../../api/admin.api', () => ({
  adminApi: {
    getStats: vi.fn(),
    listUsers: vi.fn(),
    getUserDetail: vi.fn(),
    listBookings: vi.fn(),
    getEventAttendees: vi.fn(),
  },
}));

function renderAttendeesPage() {
  return render(
    <MemoryRouter initialEntries={['/admin/events/7/attendees']}>
      <ToastProvider>
        <Routes>
          <Route path="/admin/events/:id/attendees" element={<AdminEventAttendeesPage />} />
        </Routes>
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('AdminEventAttendeesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders event attendees summary cards and attendee list', async () => {
    vi.mocked(adminApi.getEventAttendees).mockResolvedValue({
      event: {
        id: 7,
        eventCode: 'NEON-07',
        name: 'Midnight Synthwave',
        venue: 'Skyline Dome',
        category: 'concert',
        dateTime: '2026-08-15T20:00:00.000Z',
        ticketPrice: 60,
        seatsAvailable: 40,
      },
      summary: {
        totalBookings: 2,
        confirmedBookings: 2,
        cancelledBookings: 0,
        totalTicketsSold: 5,
        checkedInCount: 1,
        totalRevenue: 300,
      },
      attendees: [
        {
          bookingId: 11,
          userId: 3,
          name: 'Priya Sharma',
          email: 'priya@example.com',
          tickets: 3,
          totalPrice: 180,
          bookedAt: '2026-07-01T10:00:00.000Z',
          status: 'CONFIRMED',
          checkedInAt: '2026-07-02T19:00:00.000Z',
        },
        {
          bookingId: 12,
          userId: 4,
          name: 'Elena Rostova',
          email: 'elena@example.com',
          tickets: 2,
          totalPrice: 120,
          bookedAt: '2026-07-01T11:00:00.000Z',
          status: 'CONFIRMED',
          checkedInAt: null,
        },
      ],
    });

    renderAttendeesPage();

    expect(await screen.findByRole('heading', { name: 'Midnight Synthwave' })).toBeInTheDocument();
    expect(screen.getByText('$300.00')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.getAllByText('Priya Sharma').length).toBeGreaterThan(0);
    expect(screen.getAllByText('priya@example.com').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Elena Rostova').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/checked in/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/not checked in/i).length).toBeGreaterThan(0);
  });

  it('shows error state and retries on failure', async () => {
    const user = userEvent.setup();
    vi.mocked(adminApi.getEventAttendees)
      .mockRejectedValueOnce(new Error('Event not found'))
      .mockResolvedValueOnce({
        event: {
          id: 7,
          eventCode: 'NEON-07',
          name: 'Midnight Synthwave',
          venue: 'Skyline Dome',
          category: 'concert',
          dateTime: '2026-08-15T20:00:00.000Z',
          ticketPrice: 60,
          seatsAvailable: 40,
        },
        summary: {
          totalBookings: 0,
          confirmedBookings: 0,
          cancelledBookings: 0,
          totalTicketsSold: 0,
          checkedInCount: 0,
          totalRevenue: 0,
        },
        attendees: [],
      });

    renderAttendeesPage();

    expect(await screen.findByText(/event not found/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /try again/i }));

    await waitFor(() => {
      expect(screen.getByText(/no attendees yet/i)).toBeInTheDocument();
    });
  });
});
