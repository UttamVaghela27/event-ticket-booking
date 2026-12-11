import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { ConflictError } from '../errors/AppError';
import { IUserRepository, PrismaUserRepository } from '../repositories/user.repository';
import { PublicUser } from '../services/auth.service';

const SALT_ROUNDS = 10;

const adminEnvSchema = z.object({
  ADMIN_NAME: z.string({ required_error: 'ADMIN_NAME is required' }).trim().min(1, 'ADMIN_NAME is required'),
  ADMIN_EMAIL: z
    .string({ required_error: 'ADMIN_EMAIL is required' })
    .trim()
    .email('Valid ADMIN_EMAIL is required'),
  ADMIN_PASSWORD: z
    .string({ required_error: 'ADMIN_PASSWORD is required' })
    .min(8, 'ADMIN_PASSWORD must be at least 8 characters'),
});

/**
 * Idempotently seeds an ADMIN account using credentials supplied via environment variables.
 */
export async function seedAdmin(
  userRepository: IUserRepository,
  envVars: NodeJS.ProcessEnv = process.env,
): Promise<PublicUser> {
  const parsed = adminEnvSchema.safeParse(envVars);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((issue) => issue.message).join('; '));
  }

  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = parsed.data;
  const existing = await userRepository.findByEmail(ADMIN_EMAIL);

  if (existing) {
    if (existing.role !== 'ADMIN') {
      throw new ConflictError('A non-admin user already exists with this ADMIN_EMAIL');
    }

    return {
      id: existing.id,
      name: existing.name,
      email: existing.email,
      role: existing.role,
    };
  }

  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, SALT_ROUNDS);
  const created = await userRepository.create({
    name: ADMIN_NAME,
    email: ADMIN_EMAIL,
    passwordHash,
    role: 'ADMIN',
  });

  return {
    id: created.id,
    name: created.name,
    email: created.email,
    role: created.role,
  };
}

if (require.main === module) {
  dotenv.config();
  const userRepository = new PrismaUserRepository(prisma);

  seedAdmin(userRepository, process.env)
    .then((admin) => {
      console.log(`Seeded ADMIN account: ${admin.email} (id=${admin.id})`);
    })
    .catch((err: unknown) => {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`Failed to seed ADMIN account: ${message}`);
      process.exitCode = 1;
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
