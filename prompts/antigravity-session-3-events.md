## Project Name

event-ticket-booking

## Conversation Name

antigravity-session-3-events

## AI Tool

Google Antigravity

### Prompt 3

Context: Event Ticket Booking System (TDD Kata). Backend is in backend/
(Node.js, TypeScript, Express, Prisma SQLite, Jest + Supertest, layered:
routes -> controllers -> services -> repositories). Authentication is
already complete: authenticate and requireAdmin middleware exist, plus a
way to seed an ADMIN user for tests. First check git log and the current
test results, and continue from the current state.

Task: implement ALL event features autonomously in one run, strictly
using TDD, without stopping to ask me between stages.

Event fields: id, eventCode (unique), name, venue, category (concert,
conference, sports, theatre), dateTime, ticketPrice, seatsAvailable.

Scope (all endpoints require authenticate; the ones marked ADMIN also
require requireAdmin):

1. POST /api/events (ADMIN): zod validation (all fields required,
   ticketPrice >= 0, seatsAvailable integer >= 0, valid category,
   valid ISO dateTime). Duplicate eventCode -> 409 with a clear message.
   Return 201.
2. GET /api/events: list only UPCOMING events (dateTime in the future),
   sorted by dateTime ascending.
3. GET /api/events/search: query params name, venue, category,
   dateFrom, dateTo, minPrice, maxPrice. All optional, combinable,
   case-insensitive partial match for name and venue, upcoming events
   only unless dateFrom is explicitly in the past. Invalid params -> 400.
   IMPORTANT: register this route BEFORE any /:id route.
4. PUT /api/events/:id (ADMIN): update details; changing eventCode to
   one that already exists on another event -> 409; unknown id -> 404.
   Do not let this endpoint set a negative seatsAvailable.
5. DELETE /api/events/:id (ADMIN): 204 on success, 404 if unknown.
6. POST /api/events/:id/add-seats (ADMIN): body { "seats": 50 };
   seats must be a whole number >= 1; increases seatsAvailable; 404 if
   unknown event.
7. Unit tests for EventService and integration tests (Supertest) for
   every endpoint, covering 401 (no token), 403 (non-admin), 400, 404,
   409 and success cases. Use the existing separate test database.
8. Keep code clean, SOLID, with meaningful comments. Use a clock
   abstraction (or injectable "now") so tests for "upcoming" and "past"
   events are deterministic.

Git workflow (very important):

- For EACH behaviour (create event, list upcoming, search, update,
  delete, add seats) make three SEPARATE commits in this order:
  1. RED: failing tests only. Run npm test and confirm they fail.
  2. GREEN: minimal implementation. Run npm test and confirm all pass.
  3. REFACTOR: cleanup, tests still pass.

- Never combine RED and GREEN in one commit. Do NOT run git push.
- Do not commit .env, \*.db or any secret.
