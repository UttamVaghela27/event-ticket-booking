import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../config/env';
import { ForbiddenError, UnauthorizedError } from '../errors/AppError';
import { AuthTokenPayload } from '../services/auth.service';

const tokenPayloadSchema = z.object({
  userId: z.number().int().positive(),
  email: z.string().email(),
  role: z.enum(['USER', 'ADMIN']),
});

function extractBearerToken(authHeader?: string): string | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

function verifyJwtToken(token: string): AuthTokenPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    const parsed = tokenPayloadSchema.safeParse(decoded);

    if (!parsed.success) {
      throw new UnauthorizedError('Invalid or expired token');
    }

    return parsed.data;
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      throw err;
    }
    throw new UnauthorizedError('Invalid or expired token');
  }
}

/**
 * Verifies the Bearer JWT in the Authorization header and attaches the decoded user to req.user.
 */
export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) {
    throw new UnauthorizedError('Authentication token is required');
  }

  req.user = verifyJwtToken(token);
  next();
}

/**
 * Ensures the authenticated user has ADMIN role.
 */
export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }

  if (req.user.role !== 'ADMIN') {
    throw new ForbiddenError('Admin access required');
  }

  next();
}
