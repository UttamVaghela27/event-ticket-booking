import express, { Express } from 'express';
import { prisma } from './config/prisma';
import { HealthController } from './controllers/health.controller';
import { PrismaHealthRepository } from './repositories/health.repository';
import { createHealthRouter } from './routes/health.routes';
import { HealthService } from './services/health.service';

/**
 * Builds and configures the Express application without binding to a port,
 * allowing Supertest to test routes directly.
 */
export function createApp(): Express {
  const app = express();
  app.use(express.json());

  // Wire layered dependencies: repository -> service -> controller -> routes
  const healthRepository = new PrismaHealthRepository(prisma);
  const healthService = new HealthService(healthRepository);
  const healthController = new HealthController(healthService);

  app.use('/health', createHealthRouter(healthController));

  return app;
}

const app = createApp();
export default app;
