import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ticketsApi } from '../../api/tickets.api';
import { ToastProvider } from '../../context/ToastContext';
import { VerifyTicketResponse } from '../../types/ticket.types';
import { AdminVerifyPage } from '../AdminVerifyPage';

let mockScannedToken = 'scan-token-1';

vi.mock('../../api/tickets.api', () => ({
  ticketsApi: {
    verifyTicket: vi.fn(),
  },
}));

vi.mock('../../components/admin/QrScannerBox', () => ({
  QrScannerBox: ({
    paused,
    onScan,
  }: {
    paused: boolean;
    onScan: (decodedText: string) => void;
  }) => (
    <div data-testid="mock-qr-scanner" data-paused={String(paused)}>
      <button type="button" onClick={() => onScan(mockScannedToken)}>
        Simulate QR Scan
      </button>
    </div>
  ),
}));

function renderVerifyPage() {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <AdminVerifyPage />
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('AdminVerifyPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockScannedToken = 'scan-token-1';
  });

  it('validates non-empty manual token and submits trimmed token on Verify click', async () => {
    const user = userEvent.setup();
    vi.mocked(ticketsApi.verifyTicket).mockResolvedValue({
      result: 'ALLOWED',
      message: 'Entry allowed',
      bookingId: 12,
      eventName: 'Synthwave Live',
      eventCode: 'SYN-01',
      attendeeName: 'Alice Doe',
      tickets: 2,
      checkedInAt: '2026-07-15T19:00:00.000Z',
    });

    renderVerifyPage();

    const verifyBtn = screen.getByRole('button', { name: /^verify$/i });
    await user.click(verifyBtn);
    expect(screen.getByText(/enter a ticket token/i)).toBeInTheDocument();
    expect(ticketsApi.verifyTicket).not.toHaveBeenCalled();

    const input = screen.getByLabelText(/manual ticket token/i);
    await user.type(input, '  manual-token-999  ');
    await user.click(verifyBtn);

    await waitFor(() => {
      expect(ticketsApi.verifyTicket).toHaveBeenCalledWith('manual-token-999');
    });
  });

  it('renders green ALLOWED result with event name, attendee name, and ticket count', async () => {
    const user = userEvent.setup();
    vi.mocked(ticketsApi.verifyTicket).mockResolvedValue({
      result: 'ALLOWED',
      message: 'Entry allowed',
      bookingId: 12,
      eventName: 'Neon Concert Night',
      eventCode: 'NEON-1',
      attendeeName: 'Jane Visitor',
      tickets: 3,
      checkedInAt: '2026-07-15T19:05:00.000Z',
    });

    renderVerifyPage();

    await user.click(screen.getByRole('button', { name: /simulate qr scan/i }));

    const panel = await screen.findByTestId('verify-result-panel');
    expect(panel).toHaveAttribute('data-result', 'ALLOWED');
    expect(panel).toHaveTextContent(/entry allowed/i);
    expect(panel).toHaveTextContent('Neon Concert Night');
    expect(panel).toHaveTextContent('Jane Visitor');
    expect(panel).toHaveTextContent(/3 tickets/i);
  });

  it('renders amber ALREADY_USED result with check-in time', async () => {
    const user = userEvent.setup();
    vi.mocked(ticketsApi.verifyTicket).mockResolvedValue({
      result: 'ALREADY_USED',
      message: 'Ticket already checked in',
      bookingId: 14,
      eventName: 'Tech Summit',
      attendeeName: 'Bob Smith',
      tickets: 1,
      checkedInAt: '2026-07-15T18:30:00.000Z',
    });

    renderVerifyPage();

    await user.click(screen.getByRole('button', { name: /simulate qr scan/i }));

    const panel = await screen.findByTestId('verify-result-panel');
    expect(panel).toHaveAttribute('data-result', 'ALREADY_USED');
    expect(panel).toHaveTextContent(/already checked in/i);
    expect(panel).toHaveTextContent(/checked in at/i);
  });

  it.each<{ result: VerifyTicketResponse['result']; message: string }>([
    { result: 'CANCELLED', message: 'Booking has been cancelled' },
    { result: 'INVALID', message: 'Ticket belongs to a past event or is invalid' },
    { result: 'NOT_FOUND', message: 'Ticket not found' },
  ])('renders red $result result with clear error message', async ({ result, message }) => {
    const user = userEvent.setup();
    vi.mocked(ticketsApi.verifyTicket).mockResolvedValue({
      result,
      message,
    });

    renderVerifyPage();

    await user.click(screen.getByRole('button', { name: /simulate qr scan/i }));

    const panel = await screen.findByTestId('verify-result-panel');
    expect(panel).toHaveAttribute('data-result', result);
    expect(panel).toHaveTextContent(message);
  });

  it('pauses scanner and ignores duplicate scans until Scan next is clicked', async () => {
    const user = userEvent.setup();
    vi.mocked(ticketsApi.verifyTicket).mockResolvedValue({
      result: 'ALLOWED',
      message: 'Entry allowed',
      bookingId: 1,
      eventName: 'Arena Show',
      attendeeName: 'Sam Lee',
      tickets: 1,
      checkedInAt: '2026-07-15T19:00:00.000Z',
    });

    renderVerifyPage();

    const scanner = screen.getByTestId('mock-qr-scanner');
    expect(scanner).toHaveAttribute('data-paused', 'false');

    await user.click(screen.getByRole('button', { name: /simulate qr scan/i }));

    await screen.findByTestId('verify-result-panel');
    expect(scanner).toHaveAttribute('data-paused', 'true');

    // Duplicate triggers while paused should not re-call API
    await user.click(screen.getByRole('button', { name: /simulate qr scan/i }));
    expect(ticketsApi.verifyTicket).toHaveBeenCalledTimes(1);

    // Click Scan next -> resumes scanner and clears result panel
    await user.click(screen.getByRole('button', { name: /scan next/i }));
    expect(screen.queryByTestId('verify-result-panel')).not.toBeInTheDocument();
    expect(scanner).toHaveAttribute('data-paused', 'false');

    // Scanning a different token works after Scan next
    mockScannedToken = 'scan-token-2';
    await user.click(screen.getByRole('button', { name: /simulate qr scan/i }));
    await waitFor(() => {
      expect(ticketsApi.verifyTicket).toHaveBeenCalledWith('scan-token-2');
    });
  });
});
