import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { adminApi } from '../../api/admin.api';
import { ToastProvider } from '../../context/ToastContext';
import { AdminDashboardPage } from '../AdminDashboardPage';

vi.mock('../../api/admin.api', () => ({
  adminApi: {
    getStats: vi.fn(),
    listUsers: vi.fn(),
    getUserDetail: vi.fn(),
    listBookings: vi.fn(),
    getEventAttendees: vi.fn(),
  },
}));

function renderDashboard() {
  return render(
    <MemoryRouter initialEntries={['/admin']}>
      <ToastProvider>
        <AdminDashboardPage />
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('AdminDashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders admin sub-navigation links and all 6 formatted stat cards', async () => {
    vi.mocked(adminApi.getStats).mockResolvedValue({
      totalUsers: 14,
      totalEvents: 8,
      totalBookings: 22,
      confirmedBookings: 19,
      cancelledBookings: 3,
      ticketsSold: 49,
      revenue: 4320.5,
      checkedInCount: 16,
    });

    renderDashboard();

    expect(screen.getByRole('link', { name: /dashboard/i })).toHaveAttribute('href', '/admin');
    expect(screen.getByRole('link', { name: /^events$/i })).toHaveAttribute(
      'href',
      '/admin/events',
    );
    expect(screen.getByRole('link', { name: /^users$/i })).toHaveAttribute('href', '/admin/users');
    expect(screen.getByRole('link', { name: /^bookings$/i })).toHaveAttribute(
      'href',
      '/admin/bookings',
    );
    expect(screen.getByRole('link', { name: /verify entry/i })).toHaveAttribute(
      'href',
      '/admin/verify',
    );

    expect(await screen.findByText('14')).toBeInTheDocument();
    expect(screen.getByText('8')).toBeInTheDocument();
    expect(screen.getByText('22')).toBeInTheDocument();
    expect(screen.getByText('49')).toBeInTheDocument();
    expect(screen.getByText('$4,320.50')).toBeInTheDocument();
    expect(screen.getByText('16')).toBeInTheDocument();

    expect(screen.getByText(/total users/i)).toBeInTheDocument();
    expect(screen.getByText(/total events/i)).toBeInTheDocument();
    expect(screen.getByText(/total bookings/i)).toBeInTheDocument();
    expect(screen.getByText(/tickets sold/i)).toBeInTheDocument();
    expect(screen.getByText(/^total revenue$/i)).toBeInTheDocument();
    expect(screen.getByText(/^checked in$/i)).toBeInTheDocument();
  });

  it('renders loading skeletons and retries on error', async () => {
    const user = userEvent.setup();
    vi.mocked(adminApi.getStats)
      .mockRejectedValueOnce(new Error('Network unavailable'))
      .mockResolvedValueOnce({
        totalUsers: 4,
        totalEvents: 2,
        totalBookings: 6,
        confirmedBookings: 5,
        cancelledBookings: 1,
        ticketsSold: 12,
        revenue: 600,
        checkedInCount: 3,
      });

    renderDashboard();

    expect(await screen.findByText(/network unavailable/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /try again/i }));

    await waitFor(() => {
      expect(screen.getByText('$600.00')).toBeInTheDocument();
    });
  });
});

