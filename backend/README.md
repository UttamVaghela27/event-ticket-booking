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

- **Demo events** (optional):
  ```bash
  npm run seed:demo
  ```
  Idempotently creates 4 upcoming demo events (across `concert`, `conference`, `sports`, `theatre`, including one sold-out event) and 1 past event for UI testing and screenshots.

## Scripts

- `npm run dev` — Start development server on `PORT` (default `3000`)
- `npm run build` — Compile TypeScript to `dist/`
- `npm test` — Run Jest unit & integration tests against isolated `prisma/test.db`
- `npm run test:coverage` — Run Jest with coverage report
- `npm run seed:admin` — Seed admin account from env vars
- `npm run seed:demo` — Seed demo upcoming & past events
