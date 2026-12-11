import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { bookingsApi } from '../../api/bookings.api';
import { AUTH_TOKEN_KEY, AUTH_USER_KEY } from '../../api/client';
import { eventsApi } from '../../api/events.api';
import { AuthProvider } from '../../context/AuthContext';
import { ToastProvider } from '../../context/ToastContext';
import { EventItem } from '../../types/event.types';
import { EventsDashboardPage } from '../EventsDashboardPage';

vi.mock('../../api/events.api', () => ({
  eventsApi: {
    listUpcoming: vi.fn(),
    search: vi.fn(),
  },
}));

vi.mock('../../api/bookings.api', () => ({
  bookingsApi: {
    bookEvent: vi.fn(),
  },
}));

const sampleEvents: EventItem[] = [
  {
    id: 1,
    eventCode: 'EVT-1',
    name: 'Jazz Night',
    venue: 'Blue Note',
    category: 'concert',
    dateTime: '2027-05-10T20:00:00.000Z',
    ticketPrice: 40,
    seatsAvailable: 12,
  },
  {
    id: 2,
    eventCode: 'EVT-2',
    name: 'Sold Out Match',
    venue: 'Arena',
    category: 'sports',
    dateTime: '2027-06-10T18:00:00.000Z',
    ticketPrice: 70,
    seatsAvailable: 0,
  },
];

function renderDashboard(role: 'USER' | 'ADMIN' = 'USER') {
  localStorage.setItem(AUTH_TOKEN_KEY, 'test-token');
  localStorage.setItem(
    AUTH_USER_KEY,
    JSON.stringify({ id: 1, name: 'Test User', email: 'test@example.com', role }),
  );

  return render(
    <MemoryRouter>
      <ToastProvider>
        <AuthProvider>
          <EventsDashboardPage />
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('EventsDashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('loads upcoming events, supports debounced search + clear, and refreshes seats after booking', async () => {
    const user = userEvent.setup();

    vi.mocked(eventsApi.listUpcoming)
      .mockResolvedValueOnce(sampleEvents)
      .mockResolvedValueOnce(sampleEvents)
      .mockResolvedValueOnce([
        { ...sampleEvents[0], seatsAvailable: 10 },
        sampleEvents[1],
      ]);

    vi.mocked(eventsApi.search).mockResolvedValue([sampleEvents[0]]);
    vi.mocked(bookingsApi.bookEvent).mockResolvedValue({
      id: 99,
      userId: 1,
      eventId: 1,
      tickets: 2,
      totalPrice: 80,
      bookedAt: '2026-12-11T10:00:00.000Z',
      status: 'CONFIRMED',
      ticketToken: 'uuid-99',
      checkedInAt: null,
    });

    renderDashboard('USER');

    expect(await screen.findByText('Jazz Night')).toBeInTheDocument();
    expect(screen.getByText('Sold Out Match')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();

    // Debounced search
    await user.type(screen.getByLabelText(/event name/i), 'Jazz');
    await waitFor(
      () => {
        expect(eventsApi.search).toHaveBeenCalledWith(
          expect.objectContaining({ name: 'Jazz' }),
        );
      },
      { timeout: 1500 },
    );

    // Clear resets filters and reloads upcoming events
    await user.click(screen.getByRole('button', { name: /clear/i }));
    await waitFor(() => {
      expect(eventsApi.listUpcoming).toHaveBeenCalledTimes(2);
    });

    // Book 2 tickets and verify toast + seat refresh
    const bookButtons = screen.getAllByRole('button', { name: /^book$/i });
    await user.click(bookButtons[0]);

    await user.click(screen.getByRole('button', { name: /increase tickets/i }));
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => {
      expect(bookingsApi.bookEvent).toHaveBeenCalledWith(1, 2);
    });
    expect(await screen.findByText(/confirmed 2 tickets for jazz night/i)).toBeInTheDocument();
    expect(await screen.findByText(/10 seats left/i)).toBeInTheDocument();
  });

  it('hides Book buttons and shows Admin view badges for ADMIN users', async () => {
    vi.mocked(eventsApi.listUpcoming).mockResolvedValue(sampleEvents);

    renderDashboard('ADMIN');

    expect(await screen.findByText('Jazz Night')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^book$/i })).not.toBeInTheDocument();
    expect(screen.getAllByText(/admin view/i)).toHaveLength(2);
  });

  it('displays error state when loading events fails', async () => {
    vi.mocked(eventsApi.listUpcoming).mockRejectedValue(new Error('Network down'));

    renderDashboard('USER');

    expect(await screen.findByRole('alert')).toHaveTextContent(/network down/i);
  });
});
