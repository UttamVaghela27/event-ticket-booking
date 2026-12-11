import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EventItem } from '../../../types/event.types';
import { BookingModal } from '../BookingModal';

const sampleEvent: EventItem = {
  id: 42,
  eventCode: 'CONF-42',
  name: 'TypeScript Summit',
  venue: 'Convention Center',
  category: 'conference',
  dateTime: '2026-08-10T09:00:00.000Z',
  ticketPrice: 49.99,
  seatsAvailable: 5,
};

describe('BookingModal', () => {
  it('renders live total price and updates it as ticket count changes', async () => {
    const user = userEvent.setup();
    render(
      <BookingModal
        event={sampleEvent}
        isOpen={true}
        isSubmitting={false}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
      />,
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('TypeScript Summit')).toBeInTheDocument();
    expect(screen.getByTestId('booking-total-price')).toHaveTextContent('$49.99');

    const input = screen.getByLabelText(/number of tickets/i);
    await user.clear(input);
    await user.type(input, '3');

    expect(screen.getByTestId('booking-total-price')).toHaveTextContent('$149.97');
  });

  it('validates whole-number ticket limits between 1 and seatsAvailable', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();

    render(
      <BookingModal
        event={sampleEvent}
        isOpen={true}
        isSubmitting={false}
        onClose={vi.fn()}
        onConfirm={onConfirm}
      />,
    );

    const input = screen.getByLabelText(/number of tickets/i);
    const confirmButton = screen.getByRole('button', { name: /confirm booking/i });

    // Exceeds available seats (max 5)
    await user.clear(input);
    await user.type(input, '6');
    expect(screen.getByText(/cannot exceed 5 available seats/i)).toBeInTheDocument();
    expect(confirmButton).toBeDisabled();

    // Below 1
    await user.clear(input);
    await user.type(input, '0');
    expect(screen.getByText(/whole number between 1 and 5/i)).toBeInTheDocument();
    expect(confirmButton).toBeDisabled();

    // Decimal
    await user.clear(input);
    await user.type(input, '2.5');
    expect(screen.getByText(/whole number between 1 and 5/i)).toBeInTheDocument();
    expect(confirmButton).toBeDisabled();

    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('calls onConfirm with event id and ticket count when valid', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn().mockResolvedValue(undefined);

    render(
      <BookingModal
        event={sampleEvent}
        isOpen={true}
        isSubmitting={false}
        onClose={vi.fn()}
        onConfirm={onConfirm}
      />,
    );

    await user.click(screen.getByRole('button', { name: /increase tickets/i }));
    expect(screen.getByTestId('booking-total-price')).toHaveTextContent('$99.98');

    await user.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(onConfirm).toHaveBeenCalledWith(42, 2);
  });
});
