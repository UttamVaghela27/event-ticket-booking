import { Request, Response } from 'express';
import { ForbiddenError } from '../errors/AppError';
import { AuthService } from '../services/auth.service';
import { registerSchema } from '../validators/auth.validator';

/**
 * HTTP controller for authentication endpoints.
 */
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * Handles POST /api/auth/register; always assigns USER role on public signup.
   */
  register = async (req: Request, res: Response): Promise<void> => {
    const data = registerSchema.parse(req.body);

    if (data.role === 'ADMIN') {
      throw new ForbiddenError('Cannot register with ADMIN role via public signup');
    }

    const user = await this.authService.register({
      name: data.name,
      email: data.email,
      password: data.password,
    });

    res.status(201).json(user);
  };
}
