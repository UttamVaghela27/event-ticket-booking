import { act, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { AUTH_TOKEN_KEY, AUTH_USER_KEY } from '../../../api/client';
import { AuthProvider } from '../../../context/AuthContext';
import { ToastProvider } from '../../../context/ToastContext';
import { NotFoundPage } from '../../../pages/NotFoundPage';
import { Navbar } from '../../layout/Navbar';
import { AdminRoute } from '../AdminRoute';

function renderWithAuth(
  initialPath: string,
  storedUser: { id: number; name: string; email: string; role: 'USER' | 'ADMIN' } | null,
) {
  if (storedUser) {
    localStorage.setItem(AUTH_TOKEN_KEY, 'valid-token');
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(storedUser));
  }

  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <ToastProvider>
        <AuthProvider>
          <Navbar />
          <Routes>
            <Route path="/login" element={<div>Login Page</div>} />
            <Route path="/" element={<div>Home Dashboard</div>} />
            <Route element={<AdminRoute />}>
              <Route path="/admin" element={<div>Admin Panel</div>} />
              <Route path="/admin/events" element={<div>Admin Events Panel</div>} />
              <Route path="/admin/users" element={<div>Admin Users Panel</div>} />
              <Route path="/admin/users/:id" element={<div>Admin User Detail Panel</div>} />
              <Route path="/admin/bookings" element={<div>Admin Bookings Panel</div>} />
              <Route path="/admin/events/:id/attendees" element={<div>Admin Attendees Panel</div>} />
              <Route path="/admin/verify" element={<div>Admin Verify Panel</div>} />
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('AdminRoute and NotFoundPage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('redirects unauthenticated visitors on /admin to /login', () => {
    renderWithAuth('/admin', null);
    expect(screen.getByText('Login Page')).toBeInTheDocument();
  });

  it('redirects non-admin USER on /admin back to /', () => {
    renderWithAuth('/admin', {
      id: 2,
      name: 'Regular User',
      email: 'user@example.com',
      role: 'USER',
    });

    expect(screen.getByText('Home Dashboard')).toBeInTheDocument();
    expect(screen.queryByText('Admin Panel')).not.toBeInTheDocument();
  });

  it('allows ADMIN users to access /admin and redirects non-admin USER on /admin/verify', () => {
    renderWithAuth('/admin', {
      id: 1,
      name: 'Admin User',
      email: 'admin@example.com',
      role: 'ADMIN',
    });

    expect(screen.getByText('Admin Panel')).toBeInTheDocument();

    localStorage.clear();
    renderWithAuth('/admin/verify', {
      id: 2,
      name: 'Regular User',
      email: 'user@example.com',
      role: 'USER',
    });

    expect(screen.getAllByText('Home Dashboard').length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText('Admin Verify Panel')).not.toBeInTheDocument();
  });

  it('renders a friendly 404 NotFoundPage for unknown routes', () => {
    renderWithAuth('/unknown-page', null);

    expect(screen.getByRole('heading', { name: /404|page not found/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to events|home/i })).toHaveAttribute(
      'href',
      '/',
    );
  });

  it('shows a friendly session expired notification when unauthorized event fires', async () => {
    const { triggerUnauthorizedForTest } = await import('../../../api/client');
    renderWithAuth('/admin', {
      id: 1,
      name: 'Admin User',
      email: 'admin@example.com',
      role: 'ADMIN',
    });

    act(() => {
      triggerUnauthorizedForTest();
    });

    expect(await screen.findByText(/session expired/i)).toBeInTheDocument();
    expect(screen.getByText('Login Page')).toBeInTheDocument();
  });

  it('shows My Bookings only for USER and Admin + Verify links only for ADMIN', () => {
    const { unmount } = renderWithAuth('/', {
      id: 2,
      name: 'Regular User',
      email: 'user@example.com',
      role: 'USER',
    });
    expect(screen.getByRole('link', { name: /my bookings/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /^admin$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /verify/i })).not.toBeInTheDocument();
    unmount();

    localStorage.clear();
    renderWithAuth('/', {
      id: 1,
      name: 'Admin User',
      email: 'admin@example.com',
      role: 'ADMIN',
    });
    expect(screen.getByRole('link', { name: /^admin$/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /verify/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /my bookings/i })).not.toBeInTheDocument();
  });

  it.each([
    '/admin/events',
    '/admin/users',
    '/admin/users/5',
    '/admin/bookings',
    '/admin/events/1/attendees',
    '/admin/verify',
  ])('redirects non-admin USER away from %s to /', (adminPath) => {
    renderWithAuth(adminPath, {
      id: 2,
      name: 'Regular User',
      email: 'user@example.com',
      role: 'USER',
    });

    expect(screen.getByText('Home Dashboard')).toBeInTheDocument();
  });
});
