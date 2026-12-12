import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { adminApi } from '../../api/admin.api';
import { ToastProvider } from '../../context/ToastContext';
import { AdminUserDetailPage } from '../AdminUserDetailPage';

vi.mock('../../api/admin.api', () => ({
  adminApi: {
    getStats: vi.fn(),
    listUsers: vi.fn(),
    getUserDetail: vi.fn(),
    listBookings: vi.fn(),
    getEventAttendees: vi.fn(),
  },
}));

describe('AdminUserDetailPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders user summary and booking history with status and checked-in badges', async () => {
    vi.mocked(adminApi.getUserDetail).mockResolvedValue({
      user: {
        id: 21,
        name: 'Alex Rivera',
        email: 'alex@example.com',
        role: 'USER',
        createdAt: '2026-06-01T10:00:00.000Z',
        bookingsCount: 2,
        totalSpent: 119.98,
      },
      bookings: [
        {
          id: 101,
          tickets: 2,
          totalPrice: 119.98,
          bookedAt: '2026-06-10T12:00:00.000Z',
          status: 'CONFIRMED',
          checkedInAt: '2026-06-11T18:00:00.000Z',
          event: {
            id: 5,
            eventCode: 'DEMO-CONC-01',
            name: 'Midnight Synthwave Live',
            venue: 'Skyline Amphitheatre',
            category: 'concert',
            dateTime: '2026-07-01T19:00:00.000Z',
          },
        },
        {
          id: 102,
          tickets: 1,
          totalPrice: 149,
          bookedAt: '2026-06-09T12:00:00.000Z',
          status: 'CANCELLED',
          checkedInAt: null,
          event: {
            id: 6,
            eventCode: 'DEMO-CONF-02',
            name: 'Cloud Summit',
            venue: 'Metro Center',
            category: 'conference',
            dateTime: '2026-07-10T10:00:00.000Z',
          },
        },
      ],
    });

    render(
      <MemoryRouter initialEntries={['/admin/users/21']}>
        <ToastProvider>
          <Routes>
            <Route path="/admin/users/:id" element={<AdminUserDetailPage />} />
          </Routes>
        </ToastProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: 'Alex Rivera' })).toBeInTheDocument();
    expect(screen.getByText('alex@example.com')).toBeInTheDocument();
    expect(screen.getAllByText('$119.98').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Midnight Synthwave Live').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Confirmed').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Cancelled').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/checked in/i).length).toBeGreaterThan(0);
  });
});
