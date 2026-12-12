import { bootstrapDatabase } from '../../src/scripts/bootstrap';

describe('bootstrapDatabase', () => {
  it('runs migrations when User table is missing, seeds admin from env, and seeds demo when events table is empty', async () => {
    const checkUserTableExists = jest.fn().mockRejectedValueOnce(new Error('no such table: User'));
    const runMigrations = jest.fn();
    const countEvents = jest.fn().mockResolvedValue(0);
    const seedAdminFn = jest.fn().mockResolvedValue({
      id: 1,
      name: 'System Admin',
      email: 'admin@example.com',
      role: 'ADMIN',
    });
    const seedDemoFn = jest.fn().mockResolvedValue([]);

    await bootstrapDatabase({
      checkUserTableExists,
      runMigrations,
      countEvents,
      seedAdminFn,
      seedDemoFn,
      envVars: {
        ADMIN_EMAIL: 'admin@example.com',
        ADMIN_PASSWORD: 'StrongPassword123',
      },
    });

    expect(runMigrations).toHaveBeenCalledTimes(1);
    expect(seedAdminFn).toHaveBeenCalledWith(
      expect.objectContaining({
        ADMIN_NAME: 'System Admin',
        ADMIN_EMAIL: 'admin@example.com',
        ADMIN_PASSWORD: 'StrongPassword123',
      }),
    );
    expect(seedDemoFn).toHaveBeenCalledTimes(1);
  });

  it('skips migrations when User table exists, skips admin if env missing, and skips demo when events already exist', async () => {
    const checkUserTableExists = jest.fn().mockResolvedValueOnce(1);
    const runMigrations = jest.fn();
    const countEvents = jest.fn().mockResolvedValue(5);
    const seedAdminFn = jest.fn();
    const seedDemoFn = jest.fn();

    await bootstrapDatabase({
      checkUserTableExists,
      runMigrations,
      countEvents,
      seedAdminFn,
      seedDemoFn,
      envVars: {},
    });

    expect(runMigrations).not.toHaveBeenCalled();
    expect(seedAdminFn).not.toHaveBeenCalled();
    expect(seedDemoFn).not.toHaveBeenCalled();
  });

  it('never fails if seedAdminFn throws or AUTO_SEED_DEMO is false', async () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const checkUserTableExists = jest.fn().mockResolvedValueOnce(1);
    const runMigrations = jest.fn();
    const countEvents = jest.fn().mockResolvedValue(0);
    const seedAdminFn = jest.fn().mockRejectedValue(new Error('Conflict'));
    const seedDemoFn = jest.fn();

    await expect(
      bootstrapDatabase({
        checkUserTableExists,
        runMigrations,
        countEvents,
        seedAdminFn,
        seedDemoFn,
        envVars: {
          ADMIN_EMAIL: 'admin@example.com',
          ADMIN_PASSWORD: 'StrongPassword123',
          AUTO_SEED_DEMO: 'false',
        },
      }),
    ).resolves.not.toThrow();

    expect(seedDemoFn).not.toHaveBeenCalled();
    warnSpy.mockRestore();
  });
});
