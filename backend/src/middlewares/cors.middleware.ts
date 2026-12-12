import { NextFunction, Request, Response } from 'express';

/**
 * Configures Cross-Origin Resource Sharing (CORS) headers using CORS_ORIGIN env var.
 * Accepts comma-separated origins (or defaults to '*' when unset).
 */
export function corsMiddleware() {
  const configured = process.env.CORS_ORIGIN?.trim() || '*';
  const allowedOrigins =
    configured === '*'
      ? null
      : configured
          .split(',')
          .map((origin) => origin.trim().replace(/\/+$/, ''))
          .filter(Boolean);

  return (req: Request, res: Response, next: NextFunction): void => {
    const requestOrigin = req.headers.origin;

    if (!allowedOrigins) {
      res.setHeader('Access-Control-Allow-Origin', '*');
    } else if (requestOrigin && allowedOrigins.includes(requestOrigin)) {
      res.setHeader('Access-Control-Allow-Origin', requestOrigin);
      res.setHeader('Vary', 'Origin');
    }

    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');

    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }

    next();
  };
}
