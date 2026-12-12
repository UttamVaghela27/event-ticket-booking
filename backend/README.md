# EventPass Backend

REST API for the Event Ticket Booking System built with a layered architecture (`routes -> controllers -> services -> repositories`).

## Setup

```bash
npm install
cp .env.example .env   # PowerShell: Copy-Item .env.example .env
npx prisma migrate dev
```

Update `JWT_SECRET` and `ADMIN_*` credentials in `.env` (never commit `.env` or `*.db`).

## Seeding Scripts

- **Admin user**:
  ```bash
  npm run seed:admin
  ```
  Reads `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` from `.env` and idempotently creates the `ADMIN` account (public `POST /api/auth/register` always creates `USER` accounts and rejects `role: "ADMIN"` with `403`).

- **Demo events, users & bookings** (optional):
  ```bash
  npm run seed:demo
  ```
  Idempotently creates 7 upcoming demo events (across `concert`, `conference`, `sports`, `theatre`, including one sold-out event), 1 past event, 4 demo `USER` accounts (`alex@example.com`, `priya@example.com`, `marcus@example.com`, `elena@example.com`), and confirmed, checked-in, and cancelled bookings for screenshots and admin reporting demos.

## Key API Endpoints

- `POST /api/auth/register`, `POST /api/auth/login` — User registration (`USER` only) & JWT login
- `GET /api/events`, `GET /api/events/search` — Upcoming events & combinable search filters (`authenticate`)
- `POST /api/events`, `PUT /api/events/:id`, `DELETE /api/events/:id`, `POST /api/events/:id/add-seats` — Admin event management (`authenticate`, `requireAdmin`)
- `POST /api/events/:id/book` — Atomic ticket booking (`USER` only; `ADMIN` returns `403`), generates unique `ticketToken`
- `GET /api/bookings/me`, `GET /api/bookings/:id`, `POST /api/bookings/:id/cancel` — Owner-only bookings (`ticketToken` returned only for `CONFIRMED`) and cancellation
- `POST /api/tickets/verify` — Admin gate verification (`requireAdmin`), returning `ALLOWED`, `ALREADY_USED`, `CANCELLED`, `INVALID`, or `NOT_FOUND`
- `GET /api/admin/stats`, `/api/admin/users`, `/api/admin/users/:id`, `/api/admin/bookings`, `/api/admin/events/:id/attendees` — Admin reporting endpoints (`requireAdmin`) for metrics, paginated users/bookings, user history, and confirmed event attendees

## Scripts

- `npm run dev` — Start development server on `PORT` (default `3000`)
- `npm run build` — Compile TypeScript to `dist/`
- `npm test` — Run Jest unit & integration tests against isolated `prisma/test.db`
- `npm run test:coverage` — Run Jest with coverage report
- `npm run seed:admin` — Seed admin account from env vars
- `npm run seed:demo` — Seed demo upcoming & past events
