import { PrismaClient } from '@prisma/client';

/**
 * Shared PrismaClient instance across repositories.
 * Avoids exhausting database connections during hot reloads or tests.
 */
export const prisma = new PrismaClient();
