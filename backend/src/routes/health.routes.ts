import { Router } from 'express';
import { HealthController } from '../controllers/health.controller';

/**
 * Creates the router for health check endpoints.
 */
export function createHealthRouter(healthController: HealthController): Router {
  const router = Router();
  router.get('/', healthController.getHealth);
  return router;
}
