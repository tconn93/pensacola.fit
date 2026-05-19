/**
 * Global error handling middleware.
 * Logs errors and returns structured JSON response.
 */
import type { Request, Response, NextFunction } from 'express';
import pino from 'pino';

const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
});

export function errorHandler(err: any, req: Request, res: Response, _next: NextFunction) {
  logger.error({ err, path: req.path, method: req.method }, 'Unhandled error');

  // Prisma known errors
  if (err?.code === 'P2025') {
    return res.status(404).json({ error: 'Resource not found' });
  }
  if (err?.code === 'P2002') {
    return res.status(409).json({ error: 'Resource already exists' });
  }

  // Firebase auth errors
  if (err?.code?.startsWith('auth/')) {
    return res.status(400).json({ error: err.message || 'Authentication error' });
  }

  // Stripe errors
  if (err?.type?.startsWith('Stripe')) {
    return res.status(402).json({ error: err.message || 'Payment processing error' });
  }

  const status = err?.status || err?.statusCode || 500;
  const message = process.env.NODE_ENV === 'production' && status === 500
    ? 'Internal server error'
    : err?.message || 'Something went wrong!';

  res.status(status).json({ error: message });
}
