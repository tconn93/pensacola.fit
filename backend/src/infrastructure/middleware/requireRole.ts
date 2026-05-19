/**
 * Role-based access control middleware factory.
 * Usage: router.post('/endpoint', authMiddleware, requireRole('COACH', 'ADMIN'), handler);
 */
import type { Response, NextFunction } from 'express';
import type { AuthRequest } from './auth.js';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export function requireRole(...roles: string[]) {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user?.uid) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      const user = await prisma.user.findUnique({
        where: { firebaseUid: req.user.uid },
        select: { role: true },
      });

      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      if (!roles.includes(user.role)) {
        return res.status(403).json({ error: `Requires one of roles: ${roles.join(', ')}` });
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}
