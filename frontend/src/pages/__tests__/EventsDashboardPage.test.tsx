import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { bookingsApi } from '../../api/bookings.api';
import { eventsApi } from '../../api/events.api';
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

function renderDashboard() {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <EventsDashboardPage />
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('EventsDashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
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
    });

    renderDashboard();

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

  it('displays error state when loading events fails', async () => {
    vi.mocked(eventsApi.listUpcoming).mockRejectedValue(new Error('Network down'));

    renderDashboard();

    expect(await screen.findByRole('alert')).toHaveTextContent(/network down/i);
  });
});
