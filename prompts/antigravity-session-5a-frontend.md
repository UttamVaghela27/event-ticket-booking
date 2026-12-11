## Project Name

event-ticket-booking

## Conversation Name

antigravity-session-5a-frontend

## AI Tool

Google Antigravity

### Prompt 5a

Context: Event Ticket Booking System (TDD Kata). Backend is complete in
backend/ (Node.js, TypeScript, Express, Prisma SQLite). Its REST API:

- POST /api/auth/register, POST /api/auth/login -> { token, user }
- GET /api/events, GET /api/events/search (name, venue, category,
  dateFrom, dateTo, minPrice, maxPrice)
- POST /api/events/:id/book { tickets }
- All event/booking endpoints need the header Authorization: Bearer <token>.
  First read the backend routes, controllers and validation so the
  frontend matches the real request/response shapes and error formats.

Task: build the frontend in frontend/ (currently empty except
.gitkeep). Requirements: HTML5, CSS3, Tailwind CSS and React
(Vite + TypeScript), as a single-page application.

Scope for THIS session:

1. Setup: Vite React-TS, Tailwind CSS (@tailwindcss/vite),
   react-router-dom, axios, Vitest + React Testing Library + jsdom.
   API base URL from VITE_API_URL (add .env.example, no secrets).
   Add npm scripts: dev, build, test, test:coverage.
2. Auth: Register and Login pages with client-side validation (same
   rules as the backend) and clear error messages from the API. Store
   the JWT and user in localStorage, attach the token with an axios
   interceptor, redirect to login on 401, add a logout button, and
   protect routes (ProtectedRoute, AdminRoute for later).
3. Events dashboard (home): responsive card grid of upcoming events
   showing name, venue, category badge, formatted date/time, price,
   seats left. Search/filter bar (name, venue, category, date range,
   price range) with a Clear button, debounced, calling
   /api/events/search. Loading skeletons, empty state, error state.
4. Booking: a "Book" button on each card opening a modal where the user
   picks the number of tickets (whole number, 1 to seats left) and sees
   the live total price. Disable the button, with a label, if the event
   is sold out ("Sold out") or already started ("Started"). Show
   success and error toasts; refresh seats after booking.
5. Design: modern, visually appealing, mobile-first responsive UI with
   a consistent colour palette, a navbar, good spacing, and accessible
   markup (labels, focus states, aria attributes).
6. Tests (write them first where practical): component tests for the
   login form validation, the booking modal (ticket limits, total
   price), and the Book button disabled states.
7. Keep code clean, organised (pages, components, api, hooks, context,
   types) with meaningful comments. Do not build My Bookings or the
   Admin UI yet.

Git workflow:

- Use small commits with conventional messages (feat, test, refactor,
  chore). For logic-heavy parts (validation, booking modal, button
  states) commit tests first (RED), then implementation (GREEN), then
  cleanup (REFACTOR), as separate commits.
  -.
