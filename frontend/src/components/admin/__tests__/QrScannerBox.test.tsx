import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QrScannerBox } from '../QrScannerBox';

const mockStart = vi.fn();
const mockStop = vi.fn();
const mockClear = vi.fn();
const mockPause = vi.fn();
const mockResume = vi.fn();

let capturedOnDecodeSuccess: ((decodedText: string) => void) | null = null;

vi.mock('html5-qrcode', () => ({
  Html5Qrcode: vi.fn().mockImplementation(() => ({
    start: (...args: unknown[]) => {
      capturedOnDecodeSuccess = args[2] as (decodedText: string) => void;
      return mockStart(...args);
    },
    stop: mockStop,
    clear: mockClear,
    pause: mockPause,
    resume: mockResume,
  })),
}));

describe('QrScannerBox', () => {
  const originalIsSecureContext = window.isSecureContext;

  beforeEach(() => {
    vi.clearAllMocks();
    capturedOnDecodeSuccess = null;
    mockStart.mockResolvedValue(undefined);
    mockStop.mockResolvedValue(undefined);
    Object.defineProperty(window, 'isSecureContext', {
      configurable: true,
      value: true,
    });
  });

  afterEach(() => {
    Object.defineProperty(window, 'isSecureContext', {
      configurable: true,
      value: originalIsSecureContext,
    });
  });

  it('starts rear camera, forwards decoded QR text, and stops on unmount', async () => {
    const user = userEvent.setup();
    const onScan = vi.fn();

    const { unmount } = render(<QrScannerBox paused={false} onScan={onScan} />);

    await user.click(screen.getByRole('button', { name: /start scanner/i }));

    await waitFor(() => {
      expect(mockStart).toHaveBeenCalledWith(
        { facingMode: 'environment' },
        expect.objectContaining({ fps: 10 }),
        expect.any(Function),
        expect.any(Function),
      );
    });

    expect(screen.getByRole('button', { name: /stop scanner/i })).toBeInTheDocument();

    act(() => {
      capturedOnDecodeSuccess?.('token-abc-123');
    });
    expect(onScan).toHaveBeenCalledWith('token-abc-123');

    unmount();

    await waitFor(() => {
      expect(mockStop).toHaveBeenCalled();
    });
  });

  it('shows a friendly message when context is not HTTPS or localhost', async () => {
    Object.defineProperty(window, 'isSecureContext', {
      configurable: true,
      value: false,
    });

    const user = userEvent.setup();
    render(<QrScannerBox paused={false} onScan={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /start scanner/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/https|localhost/i);
    expect(mockStart).not.toHaveBeenCalled();
  });

  it('shows friendly error messages for denied permission and missing camera', async () => {
    const user = userEvent.setup();
    mockStart.mockRejectedValueOnce(
      Object.assign(new Error('Permission denied'), { name: 'NotAllowedError' }),
    );

    render(<QrScannerBox paused={false} onScan={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /start scanner/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/permission/i);

    mockStart.mockRejectedValueOnce(
      Object.assign(new Error('Requested device not found'), { name: 'NotFoundError' }),
    );

    await user.click(screen.getByRole('button', { name: /start scanner/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/no camera/i);
  });
});
