import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { adminApi } from '../../api/admin.api';
import { ToastProvider } from '../../context/ToastContext';
import { AdminUsersPage } from '../AdminUsersPage';

vi.mock('../../api/admin.api', () => ({
  adminApi: {
    getStats: vi.fn(),
    listUsers: vi.fn(),
    getUserDetail: vi.fn(),
    listBookings: vi.fn(),
    getEventAttendees: vi.fn(),
  },
}));

function renderUsersPage() {
  return render(
    <MemoryRouter initialEntries={['/admin/users']}>
      <ToastProvider>
        <Routes>
          <Route path="/admin/users" element={<AdminUsersPage />} />
          <Route path="/admin/users/:id" element={<div>User Detail Route</div>} />
        </Routes>
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('AdminUsersPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders paginated users table without passwords and supports Next/Previous pagination', async () => {
    const user = userEvent.setup();
    vi.mocked(adminApi.listUsers)
      .mockResolvedValueOnce({
        data: [
          {
            id: 21,
            name: 'Alex Rivera',
            email: 'alex@example.com',
            role: 'USER',
            createdAt: '2026-06-01T10:00:00.000Z',
            bookingsCount: 3,
            totalSpent: 245.5,
          },
        ],
        page: 1,
        limit: 10,
        total: 15,
        totalPages: 2,
      })
      .mockResolvedValueOnce({
        data: [
          {
            id: 22,
            name: 'Priya Sharma',
            email: 'priya@example.com',
            role: 'USER',
            createdAt: '2026-06-02T10:00:00.000Z',
            bookingsCount: 1,
            totalSpent: 75,
          },
        ],
        page: 2,
        limit: 10,
        total: 15,
        totalPages: 2,
      });

    renderUsersPage();

    expect(await screen.findAllByText('Alex Rivera')).not.toHaveLength(0);
    expect(screen.getAllByText('alex@example.com').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$245.50').length).toBeGreaterThan(0);
    expect(screen.queryByText(/password/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /next/i }));

    await waitFor(() => {
      expect(adminApi.listUsers).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 2 }),
      );
    });
    expect(await screen.findAllByText('Priya Sharma')).not.toHaveLength(0);
  });

  it('supports debounced search and resets page back to 1', async () => {
    const user = userEvent.setup();
    vi.mocked(adminApi.listUsers).mockResolvedValue({
      data: [
        {
          id: 21,
          name: 'Alex Rivera',
          email: 'alex@example.com',
          role: 'USER',
          createdAt: '2026-06-01T10:00:00.000Z',
          bookingsCount: 2,
          totalSpent: 120,
        },
      ],
      page: 1,
      limit: 10,
      total: 1,
      totalPages: 1,
    });

    renderUsersPage();
    expect(await screen.findAllByText('Alex Rivera')).not.toHaveLength(0);

    const searchInput = screen.getByLabelText(/search users/i);
    await user.type(searchInput, 'alex@example.com');

    await waitFor(
      () => {
        expect(adminApi.listUsers).toHaveBeenLastCalledWith(
          expect.objectContaining({ search: 'alex@example.com', page: 1 }),
        );
      },
      { timeout: 2000 },
    );
  });

  it('navigates to /admin/users/:id when a user row is clicked', async () => {
    const user = userEvent.setup();
    vi.mocked(adminApi.listUsers).mockResolvedValue({
      data: [
        {
          id: 42,
          name: 'Marcus Chen',
          email: 'marcus@example.com',
          role: 'USER',
          createdAt: '2026-06-01T10:00:00.000Z',
          bookingsCount: 1,
          totalSpent: 99,
        },
      ],
      page: 1,
      limit: 10,
      total: 1,
      totalPages: 1,
    });

    renderUsersPage();

    const rows = await screen.findAllByRole('button', { name: /view bookings for marcus chen/i });
    await user.click(rows[0]);

    expect(await screen.findByText('User Detail Route')).toBeInTheDocument();
  });
});
