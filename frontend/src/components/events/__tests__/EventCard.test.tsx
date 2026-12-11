import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EventItem } from '../../../types/event.types';
import { EventCard } from '../EventCard';

const baseEvent: EventItem = {
  id: 1,
  eventCode: 'CONC-01',
  name: 'Summer Rock Festival',
  venue: 'City Arena',
  category: 'concert',
  dateTime: '2026-07-15T19:00:00.000Z',
  ticketPrice: 49.99,
  seatsAvailable: 25,
};

const fixedNow = new Date('2026-06-01T12:00:00.000Z');

describe('EventCard', () => {
  it('enables the Book button and triggers onBook for an upcoming event with seats', async () => {
    const user = userEvent.setup();
    const onBook = vi.fn();

    render(<EventCard event={baseEvent} now={fixedNow} onBook={onBook} />);

    expect(screen.getByText('Summer Rock Festival')).toBeInTheDocument();
    expect(screen.getByText('City Arena')).toBeInTheDocument();
    expect(screen.getByText(/concert/i)).toBeInTheDocument();
    expect(screen.getByText(/\$49\.99/)).toBeInTheDocument();
    expect(screen.getByText(/25 seats left/i)).toBeInTheDocument();

    const bookButton = screen.getByRole('button', { name: /^book$/i });
    expect(bookButton).toBeEnabled();

    await user.click(bookButton);
    expect(onBook).toHaveBeenCalledWith(baseEvent);
  });

  it('disables button with "Sold out" label when seatsAvailable is 0', () => {
    render(
      <EventCard
        event={{ ...baseEvent, seatsAvailable: 0 }}
        now={fixedNow}
        onBook={vi.fn()}
      />,
    );

    const button = screen.getByRole('button', { name: /sold out/i });
    expect(button).toBeDisabled();
    expect(button).toHaveTextContent('Sold out');
  });

  it('disables button with "Started" label when event dateTime has already passed', () => {
    render(
      <EventCard
        event={{ ...baseEvent, dateTime: '2026-06-01T11:59:00.000Z' }}
        now={fixedNow}
        onBook={vi.fn()}
      />,
    );

    const button = screen.getByRole('button', { name: /started/i });
    expect(button).toBeDisabled();
    expect(button).toHaveTextContent('Started');
  });

  it('hides the Book button and displays "Admin view" when isAdmin is true', () => {
    render(<EventCard event={baseEvent} now={fixedNow} isAdmin={true} onBook={vi.fn()} />);

    expect(screen.queryByRole('button', { name: /book|sold out|started/i })).not.toBeInTheDocument();
    expect(screen.getByText(/admin view/i)).toBeInTheDocument();
  });
});
