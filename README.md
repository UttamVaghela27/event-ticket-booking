# Event Ticket Booking System (EventPass)

Full-stack Event Ticket Booking application built with strict Test-Driven Development (TDD).

- **Backend (`backend/`)**: Node.js, TypeScript, Express 5, Prisma ORM (SQLite), Zod, JWT, bcrypt, Jest + Supertest.
- **Frontend (`frontend/`)**: React 19, Vite, TypeScript, Tailwind CSS v4, React Router, Axios, `qrcode.react`, `html5-qrcode`, Vitest + React Testing Library.

## Quick Start

### 1. Backend Setup & Seeding

```bash
cd backend
npm install
cp .env.example .env   # On Windows PowerShell: Copy-Item .env.example .env
npx prisma migrate dev
npm run seed:admin     # Creates the ADMIN account using ADMIN_* values in backend/.env
npm run seed:demo      # Optional: seeds 8 demo events, 4 demo users, and sample bookings
npm run dev            # Starts API server at http://localhost:3000
```

### 2. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env   # Leave VITE_API_URL empty to use Vite's /api dev proxy -> :3000
npm run dev            # Starts SPA at http://localhost:5173
```

Open [http://localhost:5173](http://localhost:5173) in your browser:
- **Regular user flow**: Click **Create account** to register a `USER` account, sign in, browse/search upcoming events, book tickets, inspect passes on **My Bookings** (`/my-bookings`) or **Ticket Details** (`/tickets/:id` with scannable QR code & PNG download), and cancel upcoming bookings.
- **Admin flow**: Sign in using the `ADMIN_EMAIL` and `ADMIN_PASSWORD` configured in `backend/.env` to land on the **Admin Dashboard** (`/admin`), manage events (`/admin/events` & `/admin/events/:id/attendees`), inspect users (`/admin/users` & `/admin/users/:id`), audit reservations (`/admin/bookings`), or scan/paste QR tokens on **Verify** (`/admin/verify`) (`ADMIN` accounts are blocked from booking tickets).

## Running Tests & Builds

```bash
# Backend
cd backend
npm test
npm run test:coverage
npm run build

# Frontend
cd frontend
npm test
npm run test:coverage
npm run build
```
