import { execSync } from 'child_process';
import { prisma } from '../config/prisma';
import { PrismaEventRepository } from '../repositories/event.repository';
import { PrismaUserRepository } from '../repositories/user.repository';
import { seedAdmin } from './seedAdmin';
import { seedDemo } from './seedDemo';

export interface BootstrapOptions {
  checkUserTableExists?: () => Promise<unknown>;
  runMigrations?: () => void;
  countEvents?: () => Promise<number>;
  seedAdminFn?: (envVars: NodeJS.ProcessEnv) => Promise<unknown>;
  seedDemoFn?: () => Promise<unknown>;
  envVars?: NodeJS.ProcessEnv;
}

async function defaultCheckSchemaReady(): Promise<void> {
  // Ensures both base tables and latest columns exist in the SQLite database.
  await prisma.$queryRawUnsafe('SELECT "createdAt" FROM "User" LIMIT 1');
  await prisma.$queryRawUnsafe('SELECT "ticketToken" FROM "Booking" LIMIT 1');
}

function defaultRunMigrations(): void {
  execSync('npx prisma migrate deploy', { stdio: 'inherit' });
}

/**
 * Ensures database schema is migrated and initial admin/demo data exist on server startup.
 * Safe for repeated runs and ephemeral filesystems (e.g. Render free tier).
 */
export async function bootstrapDatabase(options: BootstrapOptions = {}): Promise<void> {
  const envVars = options.envVars ?? process.env;
  const checkSchemaReady = options.checkUserTableExists ?? defaultCheckSchemaReady;
  const runMigrations = options.runMigrations ?? defaultRunMigrations;
  const countEvents = options.countEvents ?? (() => prisma.event.count());
  const seedAdminFn =
    options.seedAdminFn ??
    ((vars: NodeJS.ProcessEnv) => seedAdmin(new PrismaUserRepository(prisma), vars));
  const seedDemoFn =
    options.seedDemoFn ?? (() => seedDemo(new PrismaEventRepository(prisma)));

  try {
    await checkSchemaReady();
  } catch {
    console.log('Database schema missing or outdated; running prisma migrate deploy...');
    runMigrations();
  }

  const adminEmail = envVars.ADMIN_EMAIL?.trim();
  const adminPassword = envVars.ADMIN_PASSWORD;

  if (adminEmail && adminPassword) {
    try {
      await seedAdminFn({
        ...envVars,
        ADMIN_NAME: envVars.ADMIN_NAME?.trim() || 'System Admin',
        ADMIN_EMAIL: adminEmail,
        ADMIN_PASSWORD: adminPassword,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn(`Warning: failed to auto-seed admin user (${message})`);
    }
  } else if (envVars.NODE_ENV !== 'test') {
    console.warn('Skipping admin auto-seed: ADMIN_EMAIL or ADMIN_PASSWORD is not set.');
  }

  if (envVars.AUTO_SEED_DEMO !== 'false') {
    try {
      const existingEvents = await countEvents();
      if (existingEvents === 0) {
        await seedDemoFn();
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn(`Warning: failed to auto-seed demo events (${message})`);
    }
  }
}
