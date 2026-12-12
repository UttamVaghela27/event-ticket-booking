## Project Name

event-ticket-booking

## Conversation Name

antigravity-session-6-qrcode-functionality

## AI Tool

Google Antigravity

### Prompt 6

Context: Event Ticket Booking System (TDD Kata). Backend is complete in
backend/. Frontend is in frontend/ (React + Vite + TypeScript + Tailwind,
react-router-dom, axios, Vitest + React Testing Library) with auth,
events dashboard, booking modal, My Bookings and Admin UI. New backend
rules: ADMIN cannot book (403); GET /api/bookings/:id (owner only);
booking responses include `ticketToken` (only for CONFIRMED) and
`checkedInAt`; POST /api/tickets/verify (ADMIN) returns result
ALLOWED / ALREADY_USED / CANCELLED / INVALID / NOT_FOUND.
First check git log, read the existing frontend code and the backend
routes/validation so request/response shapes match.

Task: do ALL of the following in one run.

1. Modern dark + neon/gradient redesign of the whole app: near-black
   background, neon violet/cyan/pink gradient accents, glassmorphism
   cards (backdrop blur, subtle borders, glow on hover), a gradient hero
   section on the dashboard, a sticky blurred navbar, modern typography
   (Google font such as Inter or Space Grotesk), smooth transitions,
   gradient primary buttons, glowing focus states, skeleton loaders,
   styled toasts, category badges with colours, and a polished 404 page.
   Keep it responsive (375px, 768px, 1280px) and accessible (sufficient
   contrast, labels, aria, visible focus, prefers-reduced-motion).
   Restyle every existing page and modal consistently.

2. Reusable PasswordInput component with a show/hide (eye icon) toggle:
   accessible button with aria-label ("Show password"/"Hide password"),
   aria-pressed, type switches between password and text. Use it on
   Login and Register. Test it first.

3. Role-based UI fixes:
   - ADMIN never sees a Book button (show "Admin view" or hide it);
     ADMIN has no "My Bookings" link.
   - The Admin panel only manages events: add, edit, delete, add seats.
   - Show backend 403 messages properly if they ever occur.

4. Ticket details: in My Bookings, clicking a booking card opens a
   Ticket Details page (/tickets/:id, protected) loading GET
   /api/bookings/:id. Show a ticket-style layout (perforated edge look):
   event name, venue, category, date/time, event code, booking ID,
   number of tickets, total price, booked at, status badge, and for
   CONFIRMED bookings a QR code of `ticketToken` (use qrcode.react)
   with the text "Show this QR at the entrance". If checkedInAt is set,
   show "Checked in at <time>" and dim the QR. For CANCELLED bookings
   show no QR, only "Cancelled". Include a Cancel button here too, using
   the same rules as My Bookings, and a "Download QR" button (PNG).

5. Admin entry verification page (/admin/verify, AdminRoute, linked in
   the admin navbar):
   - Camera scanner using html5-qrcode (rear camera preferred, start/
     stop buttons, clean up on unmount, friendly messages for denied
     permission, no camera, or non-secure context (needs HTTPS or
     localhost)).
   - Manual fallback: textarea/input to paste the token + Verify button.
   - After each scan/verify, call POST /api/tickets/verify and show a
     large full-width result panel: ALLOWED = green "Entry allowed" with
     event name, attendee name and tickets; ALREADY_USED = amber with the
     check-in time; CANCELLED/INVALID/NOT_FOUND = red with a clear
     message. Pause scanning after a result and offer "Scan next".
     Avoid duplicate submissions of the same scan.

6. Tests (tests first where practical): PasswordInput toggle, Book
   button hidden for ADMIN, Ticket Details (QR shown only for
   CONFIRMED, not for CANCELLED), verify page result rendering for each
   result type (mock the API and mock the camera component), route
   guards. Run test:coverage.

7. Seed/demo: make sure `npm run seed:demo` (backend) still works and
   add a few more demo events across categories, so screenshots look
   good. Update both READMEs.

Git workflow:

- Small commits with conventional messages. For logic-heavy parts
  (PasswordInput, role-based UI, ticket details, verify results)
  commit tests first (RED), then implementation (GREEN), then cleanup
  (REFACTOR), as separate commits.
