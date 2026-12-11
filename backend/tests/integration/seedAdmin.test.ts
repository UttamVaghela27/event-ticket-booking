import bcrypt from 'bcrypt';
import { prisma } from '../../src/config/prisma';
import { ConflictError } from '../../src/errors/AppError';
import { PrismaUserRepository } from '../../src/repositories/user.repository';
import { seedAdmin } from '../../src/scripts/seedAdmin';

describe('seedAdmin', () => {
  const userRepository = new PrismaUserRepository(prisma);

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('should create an ADMIN user with bcrypt-hashed password from env config', async () => {
    const admin = await seedAdmin(userRepository, {
      ADMIN_NAME: 'System Admin',
      ADMIN_EMAIL: 'admin@example.com',
      ADMIN_PASSWORD: 'AdminPassword123!',
    });

    expect(admin).toEqual({
      id: expect.any(Number),
      name: 'System Admin',
      email: 'admin@example.com',
      role: 'ADMIN',
    });
    expect(admin).not.toHaveProperty('passwordHash');

    const dbUser = await prisma.user.findUnique({
      where: { email: 'admin@example.com' },
    });
    expect(dbUser).not.toBeNull();
    expect(dbUser?.role).toBe('ADMIN');
    expect(await bcrypt.compare('AdminPassword123!', dbUser!.passwordHash)).toBe(true);
  });

  it('should be idempotent when the ADMIN user already exists', async () => {
    const envVars = {
      ADMIN_NAME: 'System Admin',
      ADMIN_EMAIL: 'admin@example.com',
      ADMIN_PASSWORD: 'AdminPassword123!',
    };

    const first = await seedAdmin(userRepository, envVars);
    const second = await seedAdmin(userRepository, envVars);

    expect(second.id).toBe(first.id);
    expect(second.role).toBe('ADMIN');

    const count = await prisma.user.count({
      where: { email: 'admin@example.com' },
    });
    expect(count).toBe(1);
  });

  it('should throw a clear error when required admin env vars are missing or invalid', async () => {
    await expect(seedAdmin(userRepository, {})).rejects.toThrow(/ADMIN_/i);

    await expect(
      seedAdmin(userRepository, {
        ADMIN_NAME: 'System Admin',
        ADMIN_EMAIL: 'admin@example.com',
        ADMIN_PASSWORD: 'short',
      }),
    ).rejects.toThrow(/8 characters/i);
  });

  it('should throw ConflictError if a non-admin user already exists with ADMIN_EMAIL', async () => {
    await prisma.user.create({
      data: {
        name: 'Regular User',
        email: 'admin@example.com',
        passwordHash: 'hashed',
        role: 'USER',
      },
    });

    await expect(
      seedAdmin(userRepository, {
        ADMIN_NAME: 'System Admin',
        ADMIN_EMAIL: 'admin@example.com',
        ADMIN_PASSWORD: 'AdminPassword123!',
      }),
    ).rejects.toThrow(ConflictError);
  });
});
