import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';

/**
 * Creates the router for authentication endpoints.
 */
export function createAuthRouter(authController: AuthController): Router {
  const router = Router();
  router.post('/register', authController.register);
  router.post('/login', authController.login);
  return router;
}
