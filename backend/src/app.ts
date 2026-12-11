import express, { Express } from 'express';
import { prisma } from './config/prisma';
import { AuthController } from './controllers/auth.controller';
import { HealthController } from './controllers/health.controller';
import { errorHandler } from './middlewares/error.middleware';
import { PrismaHealthRepository } from './repositories/health.repository';
import { PrismaUserRepository } from './repositories/user.repository';
import { createAuthRouter } from './routes/auth.routes';
import { createHealthRouter } from './routes/health.routes';
import { AuthService } from './services/auth.service';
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

  const userRepository = new PrismaUserRepository(prisma);
  const authService = new AuthService(userRepository);
  const authController = new AuthController(authService);

  app.use('/health', createHealthRouter(healthController));
  app.use('/api/auth', createAuthRouter(authController));

  app.use(errorHandler);

  return app;
}

const app = createApp();
export default app;
