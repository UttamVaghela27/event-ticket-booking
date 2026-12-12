# EventPass Frontend

React + TypeScript + Tailwind CSS single-page application (dark neon glassmorphic theme) for browsing, searching, booking, viewing QR tickets, verifying entry, and administering events.

## Setup

```bash
npm install
cp .env.example .env   # PowerShell: Copy-Item .env.example .env
npm run dev            # Runs at http://localhost:5173
```

Leave `VITE_API_URL=` empty during local `npm run dev` so Vite proxies `/api` and `/health` requests to `http://localhost:3000`. Camera QR scanning requires a secure context (`https://` or `http://localhost`).

## Routes

- `/login` & `/register` — Authentication with accessible show/hide password toggle and client-side validation matching backend Zod rules
- `/` — Protected Upcoming Events Dashboard with debounced multi-filter search & ticket booking modal (`USER` role; `ADMIN` sees read-only "Admin view")
- `/my-bookings` — Protected reservation history with links to ticket passes and confirmation-guarded cancellation for upcoming `CONFIRMED` bookings
- `/tickets/:id` — Protected Ticket Details stub with `ticketToken` QR code (`qrcode.react`), PNG download, check-in status, and cancellation
- `/admin` — Admin Operations Dashboard landing page (metrics cards, skeletons, retry, and sub-navigation)
- `/admin/events` — Admin-only event management console (create, edit, delete with 409 booking guard, add seats, and Attendees link)
- `/admin/events/:id/attendees` — Admin per-event confirmed attendee roster and summary cards
- `/admin/users` & `/admin/users/:id` — Admin paginated attendee directory with debounced search and booking history view
- `/admin/bookings` — Admin paginated reservations log with event and status filters
- `/admin/verify` — Admin-only gate verification (`html5-qrcode` camera scanner + manual token fallback)

## Scripts

- `npm run dev` — Start Vite dev server (`http://localhost:5173`)
- `npm run build` — Type-check (`tsc -b`) and build production bundle to `dist/`
- `npm test` — Run Vitest + React Testing Library test suite
- `npm run test:coverage` — Run Vitest with V8 coverage report
