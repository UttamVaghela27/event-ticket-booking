import { PrismaClient } from '@prisma/client';

/**
 * Abstraction for checking persistence layer availability.
 */
export interface IHealthRepository {
  isDatabaseConnected(): Promise<boolean>;
}

/**
 * Prisma-backed implementation of IHealthRepository.
 */
export class PrismaHealthRepository implements IHealthRepository {
  constructor(private readonly db: PrismaClient) {}

  async isDatabaseConnected(): Promise<boolean> {
    try {
      await this.db.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  }
}
