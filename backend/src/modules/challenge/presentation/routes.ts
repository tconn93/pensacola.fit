/**
 * Challenge routes.
 * GET    /api/challenges                  — active challenges
 * POST   /api/challenges                  — coach creates challenge
 * POST   /api/challenges/:id/join         — join challenge
 * POST   /api/challenges/:id/entries      — submit entry
 * GET    /api/challenges/:id/leaderboard  — leaderboard
 */
import { Router } from 'express';
import type { Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware, type AuthRequest } from '../../../infrastructure/middleware/auth.js';
import { requireRole } from '../../../infrastructure/middleware/requireRole.js';
import { validate } from '../../../infrastructure/middleware/validate.js';
import { createChallengeSchema, submitEntrySchema } from './validators.js';

const router = Router();
const prisma = new PrismaClient();

router.get('/challenges', authMiddleware, async (_req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const now = new Date();
    const challenges = await prisma.challenge.findMany({
      where: {
        startDate: { lte: now },
        endDate: { gte: now },
      },
      include: {
        _count: { select: { participants: true, entries: true } },
        creator: { select: { id: true, email: true, profile: true } },
      },
      orderBy: { startDate: 'desc' },
    });

    res.json(challenges);
  } catch (error) {
    next(error);
  }
});

router.post('/challenges', authMiddleware, requireRole('COACH', 'ADMIN'), validate({ body: createChallengeSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const challenge = await prisma.challenge.create({
      data: {
        ...req.body,
        startDate: new Date(req.body.startDate),
        endDate: new Date(req.body.endDate),
        createdBy: user.id,
      },
    });

    res.status(201).json(challenge);
  } catch (error) {
    next(error);
  }
});

router.post('/challenges/:id/join', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const participant = await prisma.challengeParticipant.create({
      data: {
        challengeId: req.params.id,
        userId: user.id,
      },
    });

    res.status(201).json(participant);
  } catch (error: any) {
    if (error.code === 'P2002') {
      return res.status(409).json({ error: 'Already joined this challenge' });
    }
    next(error);
  }
});

router.post('/challenges/:id/entries', authMiddleware, validate({ body: submitEntrySchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const entry = await prisma.challengeEntry.create({
      data: {
        challengeId: req.params.id,
        userId: user.id,
        date: req.body.date ? new Date(req.body.date) : new Date(),
        value: req.body.value,
        proof: req.body.proof,
        notes: req.body.notes,
      },
    });

    // Update participant score
    const participant = await prisma.challengeParticipant.findUnique({
      where: { challengeId_userId: { challengeId: req.params.id, userId: user.id } },
    });
    if (participant) {
      const totalEntries = await prisma.challengeEntry.aggregate({
        where: { challengeId: req.params.id, userId: user.id },
        _sum: { value: true },
      });
      await prisma.challengeParticipant.update({
        where: { id: participant.id },
        data: { score: totalEntries._sum.value || 0 },
      });
    }

    res.status(201).json(entry);
  } catch (error) {
    next(error);
  }
});

router.get('/challenges/:id/leaderboard', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const participants = await prisma.challengeParticipant.findMany({
      where: { challengeId: req.params.id },
      include: { user: { select: { id: true, email: true, profile: true } } },
      orderBy: { score: 'desc' },
      take: 50,
    });

    // Assign ranks
    participants.forEach((p, i) => { p.rank = i + 1; });

    res.json({ leaderboard: participants });
  } catch (error) {
    next(error);
  }
});

export default router;
