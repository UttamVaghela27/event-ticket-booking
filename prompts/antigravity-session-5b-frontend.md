## Project Name

event-ticket-booking

## Conversation Name

antigravity-session-5b-frontend

## AI Tool

Google Antigravity

### Prompt 5b

Context: Event Ticket Booking System (TDD Kata). Backend is complete in
backend/ (Node.js, TypeScript, Express, Prisma SQLite). Frontend in
frontend/ (React + Vite + TypeScript + Tailwind, react-router-dom, axios,
Vitest + React Testing Library) already has: register/login, auth
context with JWT in localStorage, axios interceptor, ProtectedRoute and
AdminRoute, events dashboard with search/filter, and the booking modal.
First check git log, read the existing frontend code and the backend
routes/validation so request/response shapes match, and continue in the
same code style.

Task: finish the frontend. Scope for THIS session:

1. My Bookings page (route /my-bookings, protected, linked in navbar):
   - Fetch GET /api/bookings/me and list bookings newest first: event
     name, venue, event code, event date/time, number of tickets, total
     price, booking date/time, and a status badge (Confirmed in green,
     Cancelled in grey/red).
   - A "Cancel" button ONLY on bookings that are CONFIRMED and whose
     event has not started yet. Clicking opens a confirmation dialog
     (no window.confirm). On success, update the list, show a success
     toast; show API errors in a toast.
   - Loading skeleton, empty state ("No bookings yet" with a link to
     events), error state with retry.

2. Admin UI (route /admin, AdminRoute; navbar link visible only to
   ADMIN users):
   - Table/list of events with eventCode, name, venue, category, date,
     price, seats left.
   - "Add event" form (modal or page): eventCode, name, venue, category
     (select: concert, conference, sports, theatre), dateTime, ticketPrice,
     seatsAvailable, with client-side validation and showing API errors,
     such as 409 "event code already exists", next to the form.
   - "Edit" (prefilled form) and "Delete" (confirmation dialog; show the
     409 message if the event has bookings).
   - "Add seats" action per event: dialog asking for a whole number >= 1.
   - Refresh the list after every action; toasts for success and errors.

3. Design polish across the whole app: consistent palette and spacing,
   responsive layout (test mentally at 375px, 768px and 1280px), tables
   that scroll or turn into cards on mobile, focus states, aria
   attributes, a 404 page, and a friendly handling of expired sessions.
   Do not use alert()/confirm().

4. Tests (tests first where practical): My Bookings (cancel button
   visible only for cancellable bookings, confirmation flow), event form
   validation, add-seats validation, and AdminRoute (non-admin
   redirected). Aim for meaningful coverage; run test:coverage.

5. Add a root-level seed helper if missing, e.g. backend
   `npm run seed:admin` and an optional `npm run seed:demo` that creates
   a few demo upcoming events and one past event, so I can take
   screenshots. Document it in the READMEs. Do not commit real secrets.

Git workflow:

- Small commits with conventional messages. For logic-heavy parts
  (cancel rules, form validation, route guards) commit tests first
  (RED), then implementation (GREEN), then cleanup (REFACTOR), as
  separate commits.
