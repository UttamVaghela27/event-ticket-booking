import bcrypt from 'bcrypt';
import request from 'supertest';
import app from '../../src/app';
import { prisma } from '../../src/config/prisma';

/**
 * Resets all database tables in foreign-key-safe order.
 */
export async function resetDatabase(): Promise<void> {
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();
}

/**
 * Creates a USER via registration + login and returns its JWT token.
 */
export async function createUserAndGetToken(
  email = 'user@example.com',
  password = 'Password123!',
): Promise<string> {
  await request(app).post('/api/auth/register').send({
    name: 'Regular User',
    email,
    password,
  });

  const loginRes = await request(app).post('/api/auth/login').send({
    email,
    password,
  });

  return loginRes.body.token as string;
}

/**
 * Seeds an ADMIN user directly in the test database and returns its JWT token via login.
 */
export async function createAdminAndGetToken(
  email = 'admin@example.com',
  password = 'AdminPassword123!',
): Promise<string> {
  const passwordHash = await bcrypt.hash(password, 10);
  await prisma.user.create({
    data: {
      name: 'Admin User',
      email,
      passwordHash,
      role: 'ADMIN',
    },
  });

  const loginRes = await request(app).post('/api/auth/login').send({
    email,
    password,
  });

  return loginRes.body.token as string;
}

export interface SeedEventOverrides {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: string;
  dateTime?: Date;
  ticketPrice?: number;
  seatsAvailable?: number;
}

/**
 * Seeds a default upcoming event in the test database.
 */
export async function seedEventInDb(overrides: SeedEventOverrides = {}) {
  return prisma.event.create({
    data: {
      eventCode: overrides.eventCode ?? 'EVT-DEFAULT',
      name: overrides.name ?? 'Sample Event',
      venue: overrides.venue ?? 'Sample Venue',
      category: overrides.category ?? 'concert',
      dateTime: overrides.dateTime ?? new Date('2026-08-01T18:00:00.000Z'),
      ticketPrice: overrides.ticketPrice ?? 50,
      seatsAvailable: overrides.seatsAvailable ?? 100,
    },
  });
}
