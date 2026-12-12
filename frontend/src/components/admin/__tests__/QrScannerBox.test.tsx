import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QrScannerBox } from '../QrScannerBox';

const mockStart = vi.fn();
const mockStop = vi.fn();
const mockClear = vi.fn();
const mockPause = vi.fn();
const mockResume = vi.fn();
const mockGetState = vi.fn();
const mockGetCameras = vi.fn();
const mockConstructorCalls = vi.fn();

let capturedOnDecodeSuccess: ((decodedText: string) => void) | null = null;
let mockState = 1; // NOT_STARTED

vi.mock('html5-qrcode', () => {
  const Html5QrcodeMock = vi.fn().mockImplementation((...ctorArgs: unknown[]) => {
    mockConstructorCalls(...ctorArgs);
    return {
      start: (...args: unknown[]) => {
        capturedOnDecodeSuccess = args[2] as (decodedText: string) => void;
        return mockStart(...args);
      },
      stop: mockStop,
      clear: mockClear,
      pause: mockPause,
      resume: mockResume,
      getState: mockGetState,
    };
  });
  Object.assign(Html5QrcodeMock, {
    getCameras: (...args: unknown[]) => mockGetCameras(...args),
  });

  return {
    Html5Qrcode: Html5QrcodeMock,
    Html5QrcodeScannerState: {
      UNKNOWN: 0,
      NOT_STARTED: 1,
      SCANNING: 2,
      PAUSED: 3,
    },
  };
});

describe('QrScannerBox', () => {
  const originalIsSecureContext = window.isSecureContext;

  beforeEach(() => {
    vi.clearAllMocks();
    capturedOnDecodeSuccess = null;
    mockState = 1;
    mockGetCameras.mockResolvedValue([]);
    mockGetState.mockImplementation(() => mockState);
    mockStart.mockImplementation(async () => {
      mockState = 2;
      return null;
    });
    mockStop.mockImplementation(async () => {
      mockState = 1;
    });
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

  it('keeps #qr-reader empty and mounted, creates Html5Qrcode once, and stops cleanly on unmount', async () => {
    const user = userEvent.setup();
    const onScan = vi.fn();

    const { container, unmount } = render(<QrScannerBox paused={false} onScan={onScan} />);

    const qrDiv = container.querySelector('#qr-reader');
    expect(qrDiv).toBeInTheDocument();
    expect(qrDiv).toHaveClass('min-h-[280px]', 'w-full');
    expect(qrDiv).not.toHaveClass('hidden');
    expect(qrDiv?.children).toHaveLength(0);

    await user.click(screen.getByRole('button', { name: /start scanner/i }));

    await waitFor(() => {
      expect(mockStart).toHaveBeenCalledWith(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        expect.any(Function),
        expect.any(Function),
      );
    });

    expect(screen.getByTestId('camera-status')).toHaveTextContent('Camera active');
    expect(container.querySelector('#qr-reader')).toBe(qrDiv);
    expect(qrDiv).not.toHaveClass('hidden');
    expect(qrDiv?.children).toHaveLength(0);
    expect(screen.getByRole('button', { name: /stop scanner/i })).toBeInTheDocument();

    act(() => {
      capturedOnDecodeSuccess?.('token-abc-123');
    });
    expect(onScan).toHaveBeenCalledWith('token-abc-123');

    await user.click(screen.getByRole('button', { name: /stop scanner/i }));
    await waitFor(() => {
      expect(mockStop).toHaveBeenCalledTimes(1);
      expect(mockClear).toHaveBeenCalledTimes(1);
    });

    // Restarting reuses the single Html5Qrcode instance
    await user.click(screen.getByRole('button', { name: /start scanner/i }));
    await waitFor(() => {
      expect(mockStart).toHaveBeenCalledTimes(2);
    });
    expect(mockConstructorCalls).toHaveBeenCalledTimes(1);

    unmount();
    await waitFor(() => {
      expect(mockStop).toHaveBeenCalledTimes(2);
    });
  });

  it('ignores double start clicks and disables button while starting camera', async () => {
    let resolveStart!: () => void;
    mockStart.mockImplementation(
      () =>
        new Promise<null>((resolve) => {
          resolveStart = () => {
            mockState = 2;
            resolve(null);
          };
        }),
    );

    render(<QrScannerBox paused={false} onScan={vi.fn()} />);

    const startBtn = screen.getByRole('button', { name: /start scanner/i });
    fireEvent.click(startBtn);
    fireEvent.click(startBtn);

    expect(await screen.findByRole('button', { name: /starting camera/i })).toBeDisabled();
    expect(screen.getByTestId('camera-status')).toHaveTextContent('Camera starting...');
    expect(mockStart).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveStart();
    });

    expect(await screen.findByRole('button', { name: /stop scanner/i })).toBeInTheDocument();
  });

  it('awaits pending start before calling stop on immediate unmount without throwing', async () => {
    let resolveStart!: () => void;
    mockStart.mockImplementation(
      () =>
        new Promise<null>((resolve) => {
          resolveStart = () => {
            mockState = 2;
            resolve(null);
          };
        }),
    );

    const { unmount } = render(<QrScannerBox paused={false} onScan={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: /start scanner/i }));
    expect(await screen.findByRole('button', { name: /starting camera/i })).toBeInTheDocument();

    // Unmount before start() resolves
    expect(() => unmount()).not.toThrow();
    expect(mockStop).not.toHaveBeenCalled();

    await act(async () => {
      resolveStart();
    });

    await waitFor(() => {
      expect(mockStop).toHaveBeenCalledTimes(1);
      expect(mockClear).toHaveBeenCalledTimes(1);
    });
  });

  it('stop button awaits pending start before calling stop', async () => {
    let resolveStart!: () => void;
    mockStart.mockImplementation(
      () =>
        new Promise<null>((resolve) => {
          resolveStart = () => {
            mockState = 2;
            resolve(null);
          };
        }),
    );

    render(<QrScannerBox paused={false} onScan={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: /start scanner/i }));
    const stopBtn = await screen.findByRole('button', { name: /stop scanner/i });
    fireEvent.click(stopBtn);

    expect(mockStop).not.toHaveBeenCalled();

    await act(async () => {
      resolveStart();
    });

    await waitFor(() => {
      expect(mockStop).toHaveBeenCalledTimes(1);
      expect(mockClear).toHaveBeenCalledTimes(1);
    });
  });

  it('shows friendly messages for insecure context, denied permission, missing camera, and camera in use', async () => {
    Object.defineProperty(window, 'isSecureContext', {
      configurable: true,
      value: false,
    });

    const user = userEvent.setup();
    render(<QrScannerBox paused={false} onScan={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /start scanner/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/https|localhost/i);
    expect(mockStart).not.toHaveBeenCalled();

    Object.defineProperty(window, 'isSecureContext', {
      configurable: true,
      value: true,
    });

    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    mockStart.mockRejectedValueOnce(
      Object.assign(new Error('Permission denied'), { name: 'NotAllowedError' }),
    );
    await user.click(screen.getByRole('button', { name: /start scanner/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/permission/i);
    expect(screen.getByTestId('camera-status')).toHaveTextContent('NotAllowedError: Permission denied');
    expect(consoleSpy).toHaveBeenCalled();

    consoleSpy.mockRestore();

    mockStart.mockRejectedValueOnce(
      Object.assign(new Error('Requested device not found'), { name: 'NotFoundError' }),
    );
    await user.click(screen.getByRole('button', { name: /start scanner/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/no camera/i);

    mockStart.mockRejectedValueOnce(
      Object.assign(new Error('Could not start video source'), { name: 'NotReadableError' }),
    );
    await user.click(screen.getByRole('button', { name: /start scanner/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/in use/i);
  });

  it('populates camera selector from getCameras and uses selected camera id', async () => {
    mockGetCameras.mockResolvedValue([
      { id: 'front-cam', label: 'Front Camera' },
      { id: 'back-cam', label: 'Back Environment Camera' },
    ]);

    const user = userEvent.setup();
    render(<QrScannerBox paused={false} onScan={vi.fn()} />);

    const select = await screen.findByLabelText(/select camera/i);
    expect(select).toHaveValue('back-cam');

    await user.selectOptions(select, 'front-cam');
    await user.click(screen.getByRole('button', { name: /start scanner/i }));

    await waitFor(() => {
      expect(mockStart).toHaveBeenCalledWith(
        'front-cam',
        { fps: 10, qrbox: { width: 220, height: 220 } },
        expect.any(Function),
        expect.any(Function),
      );
    });
  });

  it('falls back to first available camera id on OverconstrainedError', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    mockGetCameras
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ id: 'fallback-cam-0', label: 'Integrated Webcam' }]);

    mockStart
      .mockRejectedValueOnce(
        Object.assign(new Error('Constraint not satisfied'), { name: 'OverconstrainedError' }),
      )
      .mockImplementationOnce(async () => {
        mockState = 2;
        return null;
      });

    const user = userEvent.setup();
    render(<QrScannerBox paused={false} onScan={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /start scanner/i }));

    await waitFor(() => {
      expect(mockStart).toHaveBeenCalledTimes(2);
    });
    expect(mockStart).toHaveBeenNthCalledWith(
      2,
      'fallback-cam-0',
      { fps: 10, qrbox: { width: 220, height: 220 } },
      expect.any(Function),
      expect.any(Function),
    );
    expect(screen.getByTestId('camera-status')).toHaveTextContent('Camera active');
    consoleSpy.mockRestore();
  });
});
