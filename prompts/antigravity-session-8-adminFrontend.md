## Project Name

event-ticket-booking

## Conversation Name

antigravity-session-8-adminFrontend

## AI Tool

Google Antigravity

### Prompt 8

Context: Event Ticket Booking System (TDD Kata). Backend is complete in
backend/, including new admin endpoints: GET /api/admin/stats,
/api/admin/users, /api/admin/users/:id, /api/admin/bookings,
/api/admin/events/:id/attendees (all ADMIN only, paginated where noted).
Frontend is in frontend/ (React + Vite + TypeScript + Tailwind, dark
neon/gradient theme, react-router-dom, axios, Vitest + RTL) with
AdminRoute and an admin events page. First check git log, read the
existing frontend code and the backend admin routes so request/response
shapes match, and keep the same dark neon design language.

Task: build the admin overview UI in one run.

1. Admin dashboard (/admin, becomes the landing page for ADMIN): stat
   cards (total users, events, bookings, tickets sold, revenue formatted
   as currency, checked-in count) with gradient icons, skeleton loading
   and error with retry. Add an admin sub-navigation (Dashboard, Events,
   Users, Bookings, Verify Entry). Keep the existing events management
   page under /admin/events.
2. Users page (/admin/users): paginated table with debounced search
   (name/email), showing name, email, joined date, bookings count, total
   spent. Clicking a row opens /admin/users/:id showing user info and
   their bookings (event, tickets, total, date, status, checked-in).
3. Bookings page (/admin/bookings): paginated table of all bookings
   (user, event, tickets, total, booked at, status badge, checked-in
   badge) with filters: event (select), status, and a clear button.
4. Event attendees: in the admin events list add an "Attendees" action
   opening /admin/events/:id/attendees with summary cards and the
   attendee list (name, email, tickets, checked-in).
5. Tables become stacked cards on mobile, with pagination controls,
   loading skeletons, empty and error states. Never show password data.
   No alert()/confirm().
6. Tests (tests first where practical): stat cards rendering, users
   search and pagination, bookings filters, AdminRoute guards for the
   new routes, and attendees summary. Run test:coverage.
7. Make sure `npm run seed:demo` creates a few demo users with bookings
   (some cancelled, some checked in) so the pages look good in
   screenshots. Update the READMEs.

Git workflow:

- Small commits with conventional messages. For logic-heavy parts
  (pagination, filters, guards) commit tests first (RED), then
  implementation (GREEN), then cleanup (REFACTOR), as separate commits.
