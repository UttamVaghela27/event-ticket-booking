# EventPass: Event Ticket Booking System

A full-stack event ticket booking platform built as a TDD kata.
Users can browse and search events, book tickets, view QR-coded tickets and cancel bookings.
Admins manage events and seats, see users and bookings, and verify entry by scanning ticket QR codes.

- **Live app (frontend):** https://event-ticket-booking-frontend-roan.vercel.app
- **Live API (backend):** https://event-ticket-booking-eaf3.onrender.com
- **Repository:** https://github.com/UttamVaghela27/event-ticket-booking

> **Demo credentials (demo data only)**
> Admin: admin@example.com/Admin@123
> register a new account from the Register page

---

## Table of Contents

1. [Features](#features)
2. [Tech Stack](#tech-stack)
3. [Architecture](#architecture)
4. [Setup and Run Locally](#setup-and-run-locally)
5. [Environment Variables](#environment-variables)
6. [API Overview](#api-overview)
7. [Business Rules](#business-rules)
8. [TDD and Git History](#tdd-and-git-history)
9. [My AI Usage](#my-ai-usage)
10. [Known Limitations](#known-limitations)

---

## Features

### Core (from the assessment)

- Register and login with JWT authentication; roles `USER` and `ADMIN`
- Events: add, update, delete (admin), list upcoming events, search by name, venue, category, date range and price range
- Admin can add seats to an event
- Bookings: book N tickets, view my bookings, cancel a booking
- All business rules (see [Business Rules](#business-rules)) are enforced in the backend and covered by tests
- React + Tailwind single-page app with user and admin flows

### Extras (beyond the assessment PDF)

- **Admins cannot book tickets** (enforced in the backend with 403 and hidden in the UI)
- **QR-coded tickets**: each confirmed booking has a QR that holds a signed token
- **Entry verification**: admin scans the QR with the camera (or pastes the token); a ticket can be used only once
- **Admin dashboard**: totals (users, events, bookings, tickets sold, revenue), users list, bookings list, per-event attendees
- Dark neon UI, password show/hide, responsive layout, toasts, skeleton loaders

---

## Tech Stack

| Layer               | Technology                                                 |
| ------------------- | ---------------------------------------------------------- |
| Backend             | Node.js, TypeScript, Express                               |
| Database            | SQLite via Prisma ORM (file-based)                         |
| Auth and validation | JWT (`jsonwebtoken`), `bcrypt`, `zod`                      |
| Backend tests       | Jest, ts-jest, Supertest                                   |
| Frontend            | React, Vite, TypeScript, Tailwind CSS, React Router, Axios |
| Frontend tests      | Vitest, React Testing Library                              |
| QR                  | `qrcode.react` (generate), `html5-qrcode` (scan)           |
| Deployment          | Vercel (frontend), Render (backend)                        |

---

## Architecture

The backend uses a layered structure so business logic is easy to test and each layer has one job:

```
routes -> controllers -> services -> repositories -> database (Prisma)
```

- **Routes**: map URLs to controllers and attach middleware (`authenticate`, `requireAdmin`)
- **Controllers**: parse and validate input (zod), call services, shape HTTP responses
- **Services**: all business rules (seat checks, cancellation rules, token signing)
- **Repositories**: the only layer that talks to Prisma
- **Clock abstraction**: an injectable "now" makes tests for past and started events deterministic

Key design decisions:

- **No overselling:** booking and cancelling use a Prisma transaction with a conditional update (decrement only when `seatsAvailable >= tickets`), so parallel requests cannot oversell.
- **Price snapshot:** `totalPrice` is stored at booking time, so later price changes do not alter old bookings.
- **Signed ticket token:** the QR holds a JWT signed with `TICKET_SECRET` containing only `{ bookingId, type: "ticket" }`. It cannot be forged, and a login token is rejected because of the `type` check and the separate secret.
- **Single-use entry:** check-in uses a conditional update (`checkedInAt` must be null and status `CONFIRMED`), so two parallel scans allow only one entry.
- **Admin accounts** cannot be created through public registration (403). They are created by a seed script.

```
event-ticket-booking/
├── backend/
│   ├── prisma/            # schema and migrations
│   ├── src/
│   │   ├── routes/
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── repositories/
│   │   ├── middleware/
│   │   └── errors/
│   └── tests/             # unit and integration tests
├── frontend/
│   └── src/               # pages, components, api, hooks, context, types
├── docs/screenshots/
├── prompts/               # full, unedited AI chat history
└── README.md
```

---

## Setup and Run Locally

**Prerequisites:** Node.js 18+ (LTS), npm, Git

### 1. Clone

```bash
git clone <PASTE-YOUR-GITHUB-URL> event-ticket-booking
cd event-ticket-booking
```

### 2. Backend

```bash
cd backend
cp .env.example .env          # Windows PowerShell: copy .env.example .env
npm install
npx prisma migrate dev        # creates the SQLite database and tables
npm run seed:admin            # creates the ADMIN user (from env variables)
npm run seed:demo             # optional: demo events, users and bookings
npm run dev                   # http://localhost:3000
```

Health check: open `http://localhost:3000/health`.

### 3. Frontend (in a second terminal)

```bash
cd frontend
cp .env.example .env          # VITE_API_URL=http://localhost:3000
npm install
npm run dev                   # http://localhost:5173
```

### 4. Try the QR flow

1. Log in as a **user**, book tickets for an upcoming event.
2. Open **My Bookings**, click the booking to see the ticket and QR code.
3. Log in as **admin** (second browser or private window), open **Verify Entry**.
4. Scan the QR with the camera (or paste the ticket code). First scan: **Entry allowed**. Second scan: **Already used**.

> The camera needs **HTTPS or `localhost`**. A manual token fallback and an "upload QR image" option are provided.

### Run the tests

```bash
cd backend  && npm test && npm run test:coverage
cd frontend && npm test && npm run test:coverage
```

---

## Environment Variables

**backend/.env** (see `.env.example`)

| Variable                                      | Purpose                                                   |
| --------------------------------------------- | --------------------------------------------------------- |
| `DATABASE_URL`                                | SQLite file path, e.g. `file:./dev.db`                    |
| `JWT_SECRET`                                  | Secret for login tokens                                   |
| `TICKET_SECRET`                               | Secret for QR ticket tokens (different from `JWT_SECRET`) |
| `PORT`                                        | API port (default 3000)                                   |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Credentials used by `npm run seed:admin`                  |

**frontend/.env**

| Variable       | Purpose                     |
| -------------- | --------------------------- |
| `VITE_API_URL` | Base URL of the backend API |

Real secrets are never committed; `.env` and `*.db` are git-ignored.

---

## API Overview

All endpoints except register, login and health need `Authorization: Bearer <token>`.

### Auth

| Method | Endpoint             | Access | Description                                                       |
| ------ | -------------------- | ------ | ----------------------------------------------------------------- |
| POST   | `/api/auth/register` | Public | Register a user (always `USER`; `ADMIN` role in body returns 403) |
| POST   | `/api/auth/login`    | Public | Returns `{ token, user }`                                         |

### Events

| Method | Endpoint                    | Access | Description                                                                   |
| ------ | --------------------------- | ------ | ----------------------------------------------------------------------------- |
| POST   | `/api/events`               | Admin  | Create event (duplicate code returns 409)                                     |
| GET    | `/api/events`               | Auth   | List upcoming events                                                          |
| GET    | `/api/events/search`        | Auth   | Search by name, venue, category, `dateFrom`, `dateTo`, `minPrice`, `maxPrice` |
| PUT    | `/api/events/:id`           | Admin  | Update event                                                                  |
| DELETE | `/api/events/:id`           | Admin  | Delete event (409 if it has bookings)                                         |
| POST   | `/api/events/:id/add-seats` | Admin  | `{ "seats": 50 }`                                                             |

### Bookings and tickets

| Method | Endpoint                   | Access | Description                                                                                   |
| ------ | -------------------------- | ------ | --------------------------------------------------------------------------------------------- |
| POST   | `/api/events/:id/book`     | User   | `{ "tickets": 2 }` (admins get 403)                                                           |
| GET    | `/api/bookings/me`         | User   | My bookings, newest first                                                                     |
| GET    | `/api/bookings/:id`        | Owner  | One booking with `ticketToken` for confirmed bookings                                         |
| POST   | `/api/bookings/:id/cancel` | Owner  | Cancel a booking                                                                              |
| POST   | `/api/tickets/verify`      | Admin  | `{ "token": "..." }` returns `ALLOWED`, `ALREADY_USED`, `CANCELLED`, `INVALID` or `NOT_FOUND` |

### Admin reporting

| Method | Endpoint                          | Description                                                       |
| ------ | --------------------------------- | ----------------------------------------------------------------- |
| GET    | `/api/admin/stats`                | Totals: users, events, bookings, tickets sold, revenue, check-ins |
| GET    | `/api/admin/users`                | Paginated users with search, bookings count, total spent          |
| GET    | `/api/admin/users/:id`            | User details with their bookings                                  |
| GET    | `/api/admin/bookings`             | Paginated bookings with filters (`eventId`, `userId`, `status`)   |
| GET    | `/api/admin/events/:id/attendees` | Attendees of one event with summary                               |

Password hashes are never returned by any endpoint.

---

## Business Rules

| Rule              | Behaviour                                                                                                                        |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Unique event code | Creating or updating an event with an existing code is rejected with 409 and a clear message                                     |
| Ticket count      | Must be a whole number of at least 1 and not more than the seats available; otherwise 400 and seats do not change                |
| No past events    | An event whose date and time have passed cannot be booked                                                                        |
| Booking record    | Stores user, event, tickets, total price (price at booking time x tickets), booking time and status (`CONFIRMED` or `CANCELLED`) |
| Cancellation      | Only the owner, only before the event starts, never twice; the tickets return to the seats available                             |
| Admin             | Cannot book tickets                                                                                                              |
| Check-in          | A confirmed ticket can be used once; a checked-in booking can no longer be cancelled                                             |

---

## TDD and Git History

Features were built with Red-Green-Refactor. Each behaviour has separate commits:

1. `Test`: failing tests (RED)
2. `Feat`: minimal implementation (GREEN)
3. `Refactor`: cleanup with tests still passing

---

## My AI Usage

### Tools used

- **Antigravity**: main coding assistant. It wrote tests and implementation (backend, frontend, admin features, QR and camera fixes).
- **Claude (Anthropic)**: planning and guidance. I used it to break the assessment into steps, write English prompts for Antigravity, explain concepts (JWT, transactions, QR signing, Git co-author trailers) and help debug errors from screenshots. These sessions were in Gujarati; the Claude session is stored in `prompts/` as is.

### How I used them

- **Planning:** Claude helped me split the PDF into backend, frontend and extras, and choose the stack and the order of work.
- **Backend (TDD):** I gave Antigravity one feature at a time (auth, events, bookings, tickets, admin reporting) with instructions to write failing tests first, then the minimal code, then refactor, with separate commits. I ran `npm test` to confirm the RED and GREEN states myself.
- **Frontend:** Antigravity built the React pages and components from the real API shapes. I reviewed the UI in the browser and asked for changes (modern dark neon design, password show/hide, admin restrictions, ticket details with QR).
- **Extras I decided to add:** admin cannot book, QR tickets with entry check-in, and an admin overview of users and bookings.
- **Debugging:** I pasted browser console screenshots into Claude. The camera scanner threw `removeChild` and `AbortError` because React and `html5-qrcode` both controlled the same DOM node. The fix was to keep the scanner container outside React's control and serialise start and stop calls. A later black-screen problem was fixed the same way, by checking container size and video styling.
- **Prompts and history:** all sessions are saved unedited in the `prompts/` folder.

### Reflection

- AI made it much faster to produce boilerplate, tests and UI, so I could spend time on business rules and design.
- Writing the prompts precisely (rules, status codes, commit format) gave much better results than vague requests.
- I did not trust the output blindly: I ran the tests, checked the commit order, tested the API manually and tested the UI in the browser.
- Examples of things I had to catch or fix: `<for example: the camera DOM bug, admin being able to book, a UI I did not like>`.
- What I learned: `<for example: transactions and atomic updates, signed tokens, how TDD changes the way I design code>`.

---

## Known Limitations

- SQLite is used for simplicity. On free hosting the file may be reset on redeploy; PostgreSQL is the better choice for production.
- Camera scanning requires HTTPS or `localhost`; a manual token fallback is available.
- No payment integration; a booking is confirmed immediately.
- Session 1 of the AI history (planning with Claude) is in Gujarati.
