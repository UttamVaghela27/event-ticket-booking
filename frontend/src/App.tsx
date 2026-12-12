import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/layout/Navbar';
import { AdminRoute } from './components/routes/AdminRoute';
import { ProtectedRoute } from './components/routes/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AdminBookingsPage } from './pages/AdminBookingsPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminEventAttendeesPage } from './pages/AdminEventAttendeesPage';
import { AdminPage } from './pages/AdminPage';
import { AdminUserDetailPage } from './pages/AdminUserDetailPage';
import { AdminUsersPage } from './pages/AdminUsersPage';
import { AdminVerifyPage } from './pages/AdminVerifyPage';
import { EventsDashboardPage } from './pages/EventsDashboardPage';
import { LoginPage } from './pages/LoginPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { RegisterPage } from './pages/RegisterPage';
import { TicketDetailsPage } from './pages/TicketDetailsPage';

export function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <div className="min-h-screen text-slate-100">
            <Navbar />
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              <Route element={<ProtectedRoute />}>
                <Route path="/" element={<EventsDashboardPage />} />
                <Route path="/my-bookings" element={<MyBookingsPage />} />
                <Route path="/tickets/:id" element={<TicketDetailsPage />} />
              </Route>

              <Route element={<AdminRoute />}>
                <Route path="/admin" element={<AdminDashboardPage />} />
                <Route path="/admin/events" element={<AdminPage />} />
                <Route path="/admin/events/:id/attendees" element={<AdminEventAttendeesPage />} />
                <Route path="/admin/users" element={<AdminUsersPage />} />
                <Route path="/admin/users/:id" element={<AdminUserDetailPage />} />
                <Route path="/admin/bookings" element={<AdminBookingsPage />} />
                <Route path="/admin/verify" element={<AdminVerifyPage />} />
              </Route>

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </div>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
