/**
 * Reaction (Emoji) routes.
 * POST   /api/reactions   — add a reaction
 * DELETE /api/reactions   — remove a reaction
 * GET    /api/reactions   — get reactions for a target (grouped by emoji with counts)
 */
import { Router } from 'express';
import type { Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware, type AuthRequest } from '../../../infrastructure/middleware/auth.js';
import { validate } from '../../../infrastructure/middleware/validate.js';
import { addReactionSchema, removeReactionSchema, reactionsQuerySchema } from './validators.js';

const router = Router();
const prisma = new PrismaClient();

router.post('/reactions', authMiddleware, validate({ body: addReactionSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const reaction = await prisma.reaction.create({
      data: {
        userId: user.id,
        targetType: req.body.targetType,
        targetId: req.body.targetId,
        emoji: req.body.emoji,
      },
    });

    res.status(201).json(reaction);
  } catch (error: any) {
    if (error.code === 'P2002') {
      return res.status(409).json({ error: 'You already reacted with that emoji' });
    }
    next(error);
  }
});

router.delete('/reactions', authMiddleware, validate({ body: removeReactionSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    await prisma.reaction.deleteMany({
      where: {
        userId: user.id,
        targetType: req.body.targetType,
        targetId: req.body.targetId,
        emoji: req.body.emoji,
      },
    });

    res.json({ message: 'Reaction removed' });
  } catch (error) {
    next(error);
  }
});

router.get('/reactions', authMiddleware, validate({ query: reactionsQuerySchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { targetType, targetId } = req.query as any;

    const reactions = await prisma.reaction.findMany({
      where: { targetType, targetId },
      include: {
        user: { select: { id: true, email: true, profile: true } },
      },
    });

    // Group by emoji with counts
    const grouped: Record<string, { emoji: string; count: number; users: { id: string; email: string; name: string }[] }> = {};
    for (const r of reactions) {
      if (!grouped[r.emoji]) {
        grouped[r.emoji] = { emoji: r.emoji, count: 0, users: [] };
      }
      grouped[r.emoji].count++;
      const profile = (r.user.profile as any) || {};
      grouped[r.emoji].users.push({
        id: r.user.id,
        email: r.user.email,
        name: profile.name || r.user.email,
      });
    }

    res.json({ reactions: Object.values(grouped) });
  } catch (error) {
    next(error);
  }
});

export default router;
