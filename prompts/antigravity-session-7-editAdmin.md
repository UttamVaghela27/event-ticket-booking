## Project Name

event-ticket-booking

## Conversation Name

antigravity-session-3-editAdmin

## AI Tool

Google Antigravity

### Prompt 7

Context: Event Ticket Booking System (TDD Kata). Backend is in backend/
(Node.js, TypeScript, Express, Prisma SQLite, Jest + Supertest, layered:
routes -> controllers -> services -> repositories). Auth, Events,
Bookings, ticket QR check-in are complete, with an injectable clock.
First check git log and current test results, and continue from the
current state.

Task: add admin reporting endpoints autonomously in one run, strictly
using TDD, without stopping to ask me between stages. All endpoints
require authenticate + requireAdmin (401 no token, 403 non-admin).

1. GET /api/admin/stats -> { totalUsers (role USER only), totalEvents,
   totalBookings, confirmedBookings, cancelledBookings, ticketsSold
   (sum of tickets of CONFIRMED bookings), revenue (sum of totalPrice
   of CONFIRMED bookings), checkedInCount }.
2. GET /api/admin/users?search=&page=1&limit=10 -> paginated list of
   users: id, name, email, role, createdAt (add createdAt to User in the
   Prisma schema with a default of now() and a migration if missing),
   bookingsCount, totalSpent (CONFIRMED only). Case-insensitive search
   by name or email. Response: { data, page, limit, total, totalPages }.
   Validate page/limit (limit max 50) -> 400 if invalid.
   NEVER return passwordHash (add a test asserting this).
3. GET /api/admin/bookings?eventId=&userId=&status=&page=1&limit=10 ->
   paginated bookings, newest first, each with: id, tickets, totalPrice,
   status, bookedAt, checkedInAt, user { id, name, email }, event { id,
   name, eventCode, venue, dateTime }. Filters combinable. Invalid
   status/ids -> 400.
4. GET /api/admin/users/:id -> user details plus all their bookings with
   event info; 404 if unknown. No passwordHash.
5. GET /api/admin/events/:id/attendees -> for one event: event info,
   summary { totalBookings, ticketsSold, checkedIn } and the list of
   CONFIRMED bookings with user name/email, tickets, checkedInAt;
   404 if unknown event.
6. Avoid N+1 queries (use Prisma include/groupBy/aggregate).
7. Unit tests for the admin service and Supertest integration tests for
   every endpoint: 401, 403, 400, 404 and success cases, including
   pagination, search, filters, and correct numbers (e.g. cancelled
   bookings are excluded from revenue and ticketsSold). Use the
   existing separate test database. Keep code clean, SOLID, with
   meaningful comments.

Git workflow (very important):

- For EACH behaviour (stats, users list, bookings list, user details,
  event attendees) make three SEPARATE commits in this order:
  1. RED: failing tests only. Run npm test and confirm they fail.
  2. GREEN: minimal implementation. Run npm test and confirm all pass.
  3. REFACTOR: cleanup, tests still pass.
