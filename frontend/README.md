# EventPass Frontend

React + TypeScript + Tailwind CSS single-page application for browsing, searching, booking, cancelling, and administering events.

## Setup

```bash
npm install
cp .env.example .env   # PowerShell: Copy-Item .env.example .env
npm run dev            # Runs at http://localhost:5173
```

Leave `VITE_API_URL=` empty during local `npm run dev` so Vite proxies `/api` and `/health` requests to `http://localhost:3000`.

## Routes

- `/login` & `/register` — Authentication with client-side validation matching backend Zod rules
- `/` — Protected Upcoming Events Dashboard with debounced multi-filter search & ticket booking modal
- `/my-bookings` — Protected reservation history with confirmation-guarded cancellation for upcoming `CONFIRMED` bookings
- `/admin` — Admin-only event management console (create, edit, delete with 409 booking guard, add seats)

## Scripts

- `npm run dev` — Start Vite dev server (`http://localhost:5173`)
- `npm run build` — Type-check (`tsc -b`) and build production bundle to `dist/`
- `npm test` — Run Vitest + React Testing Library test suite
- `npm run test:coverage` — Run Vitest with V8 coverage report
