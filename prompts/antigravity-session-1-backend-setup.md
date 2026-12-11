## Project Name

event-ticket-booking

## Conversation Name

Backend Setup For TDD Kata

## AI Tool

Google Antigravity

### Prompt 1

I am building a TDD Kata: a full-stack Event Ticket Booking System.
The repo root has backend/, frontend/ and prompts/ folders.

Please work ONLY on backend setup for now:

- Node.js + TypeScript + Express
- Prisma ORM with SQLite (file-based, not in-memory)
- Jest + ts-jest + Supertest for tests
- JWT (jsonwebtoken) + bcrypt for auth, zod for validation

Tasks:

1. Initialise the backend project in backend/ with package.json, tsconfig, jest config, and npm scripts (dev, build, test, test:coverage).
2. Create the Prisma schema with these models:
   - User: id, name, email (unique), passwordHash, role (USER/ADMIN)
   - Event: id, eventCode (unique), name, venue, category, dateTime, ticketPrice, seatsAvailable
   - Booking: id, userId, eventId, tickets, totalPrice, bookedAt, status (CONFIRMED/CANCELLED)
3. Use a layered structure: routes -> controllers -> services -> repositories.
4. Add a .env.example (no real secrets) and a simple GET /health endpoint with a passing test.

Rules:

- Follow TDD: write the failing test first, then the minimal code, then refactor.
- Do NOT implement auth, events or bookings yet.
- Keep code clean, SOLID, with meaningful comments.
- Do not run git commit yourself; tell me what to commit and suggest a message.
