/**
 * Audit logging middleware for GDPR/HIPAA compliance.
 * Logs access to sensitive data (PHI) for accountability.
 *
 * IMPORTANT: AuditLog entries are APPEND-ONLY. Never write UPDATE or DELETE
 * queries against AuditLog. This is a compliance requirement.
 *
 * Usage:
 *   router.get('/sensitive-endpoint', authMiddleware, auditLog('READ_PROGRESS', 'Progress', (req) => req.query.userId), handler);
 */

import type { Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import pino from 'pino';
import type { AuthRequest } from './auth.js';

const prisma = new PrismaClient();
const logger = pino({ level: process.env.LOG_LEVEL || 'info', name: 'audit' });

type ResourceIdResolver = (req: AuthRequest) => string | undefined;

/**
 * Creates middleware that logs an AuditLog entry after the route handler
 * completes successfully. Failure to write the audit log NEVER blocks the
 * actual request (errors are logged to pino and swallowed).
 *
 * @param action - The action being audited (e.g., "READ_PROGRESS", "EXPORT_DATA")
 * @param resource - The resource type (e.g., "Progress", "CheckIn", "FoodEntry")
 * @param getResourceId - Optional function to extract the specific resource ID from the request
 */
export function auditLog(
  action: string,
  resource: string,
  getResourceId?: ResourceIdResolver,
) {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    // We intercept the response to log after the handler succeeds.
    // We use the 'finish' event on the response to fire after headers are sent.
    res.on('finish', async () => {
      // Only log successful requests (2xx)
      if (res.statusCode < 200 || res.statusCode >= 300) {
        return;
      }

      try {
        const firebaseUid = req.user?.uid;
        if (!firebaseUid) {
          return; // no user context to log
        }

        // Resolve Firebase UID to database user ID
        const user = await prisma.user.findUnique({
          where: { firebaseUid },
          select: { id: true },
        });

        if (!user) {
          return;
        }

        const resourceId = getResourceId ? getResourceId(req) : undefined;

        await prisma.auditLog.create({
          data: {
            userId: user.id,
            action,
            resource: resourceId ? `${resource}:${resourceId}` : resource,
            resourceId: resourceId ?? null,
            ipAddress: req.ip || req.socket.remoteAddress || 'unknown',
            userAgent: (req.headers['user-agent'] as string) ?? null,
            metadata: resourceId ? undefined : { path: req.originalUrl, method: req.method },
          },
        });
      } catch (err) {
        // Audit logging failure MUST NEVER block the actual request.
        // Log to pino for operational visibility.
        logger.error({ err, action, resource, userId: req.user?.uid }, 'Failed to write audit log');
      }
    });

    next();
  };
}
