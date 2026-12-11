## Project Name

event-ticket-booking

## Conversation Name

antigravity-session-4-bookings

## AI Tool

Google Antigravity

### Prompt 4

Context: Event Ticket Booking System (TDD Kata). Backend is in backend/
(Node.js, TypeScript, Express, Prisma SQLite, Jest + Supertest, layered:
routes -> controllers -> services -> repositories). Authentication
(authenticate, requireAdmin) and Events (CRUD, list, search, add-seats)
are already complete, and a clock abstraction (injectable "now") exists.
First check git log and the current test results, and continue from the
current state.

Task: implement ALL booking features autonomously in one run, strictly
using TDD, without stopping to ask me between stages.

Booking record fields: id, userId, eventId, tickets, totalPrice,
bookedAt, status (CONFIRMED or CANCELLED). Update the Prisma schema and
migration only if something is missing.

Scope (all endpoints require authenticate):

1. POST /api/events/:id/book body: { "tickets": 2 }
   Business rules:
   - tickets must be a whole number >= 1 (reject 0, negatives,
     decimals, strings, missing) -> 400 with a clear message.
   - tickets must not exceed seatsAvailable -> 400 (or 409) with a clear
     message. In every rejected case seatsAvailable must NOT change.
   - Event whose dateTime has already passed cannot be booked -> 400
     with a clear message.
   - Unknown event -> 404.
   - On success: seatsAvailable decreases by tickets, a booking is stored
     with status CONFIRMED, bookedAt = now, and
     totalPrice = ticket price AT THE TIME OF BOOKING x tickets.
     Return 201 with the booking.
   - The seat check, seat decrement and booking creation must happen
     atomically in a single Prisma transaction, using a conditional
     update (decrement only where seatsAvailable >= tickets) so two
     concurrent requests cannot oversell. Add a test for this
     (e.g. two parallel bookings for the last seats).
   - Add a test proving a later price change on the event does NOT
     change the totalPrice of an existing booking.
2. GET /api/bookings/me: return only the logged-in user's bookings,
   newest first, each including basic event info (name, venue,
   dateTime, eventCode). Never return other users' bookings.
3. POST /api/bookings/:id/cancel:
   - Only the user who made the booking can cancel -> 403 otherwise.
   - Unknown booking id -> 404.
   - Only before the event starts; if the event has started -> 400.
   - Already cancelled -> 409 ("booking already cancelled").
   - On success: status becomes CANCELLED and the booking's tickets are
     returned to the event's seatsAvailable, atomically in one
     transaction. Return 200 with the updated booking.
4. Event deletion edge case: DELETE /api/events/:id for an event that
   has bookings must not crash with a database error. Return 409 with a
   clear message (add a test, and fix the events service if needed).
5. Unit tests for BookingService and integration tests (Supertest) for
   every endpoint covering 401, 400, 403, 404, 409 and success cases.
   Use the existing separate test database and the clock abstraction so
   "past event" and "event already started" tests are deterministic.
6. Keep code clean, SOLID, with meaningful comments.

Git workflow (very important):

- For EACH behaviour (book tickets, concurrency/atomicity, my bookings,
  cancel booking, event delete with bookings) make three SEPARATE
  commits in this order:
  1. RED: failing tests only. Run npm test and confirm they fail.
  2. GREEN: minimal implementation. Run npm test and confirm all pass.
  3. REFACTOR: cleanup, tests still pass.

- Never combine RED and GREEN in one commit. Do NOT run git push.
- Do not commit .env, \*.db or any secret.
