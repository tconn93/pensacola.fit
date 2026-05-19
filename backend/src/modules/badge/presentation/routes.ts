/**
 * Badge routes.
 * GET /api/badges/:userId — returns all badges with earned status
 *   (userId can be a Firebase UID or Prisma database ID)
 */
import { Router } from 'express';
import type { Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware, type AuthRequest } from '../../../infrastructure/middleware/auth.js';
import { computeBadges } from '../../../infrastructure/achievements.js';

const router = Router();
const prisma = new PrismaClient();

router.get('/badges/:userId', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    // userId param may be a Firebase UID — resolve to database user ID
    let dbUserId = req.params.userId;
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { id: req.params.userId },
          { firebaseUid: req.params.userId },
        ],
      },
      select: { id: true },
    });
    if (user) {
      dbUserId = user.id;
    }

    const badges = await computeBadges(dbUserId);
    res.json({ badges });
  } catch (error) {
    next(error);
  }
});

export default router;
