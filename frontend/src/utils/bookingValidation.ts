export interface TicketValidationResult {
  value: number | null;
  error: string | null;
}

/**
 * Validates that ticket input is a whole integer between 1 and available seats.
 */
export function validateBookingTickets(
  rawInput: string,
  maxSeats: number,
): TicketValidationResult {
  const trimmed = rawInput.trim();
  if (!/^\d+$/.test(trimmed)) {
    return {
      value: null,
      error: `Enter a whole number between 1 and ${maxSeats}`,
    };
  }

  const parsed = Number(trimmed);
  if (parsed < 1) {
    return {
      value: null,
      error: `Enter a whole number between 1 and ${maxSeats}`,
    };
  }

  if (parsed > maxSeats) {
    return {
      value: null,
      error: `Cannot exceed ${maxSeats} available seats`,
    };
  }

  return { value: parsed, error: null };
}
