/**
 * WOD (Workout of the Day) routes.
 * POST /api/wod         — coach sets today's WOD
 * GET  /api/wod/today   — client gets today's WOD
 * GET  /api/wod/history — past WODs
 */
import { Router } from 'express';
import type { Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import type { Prisma } from '@prisma/client';
import { authMiddleware, type AuthRequest } from '../../../infrastructure/middleware/auth.js';
import { requireRole } from '../../../infrastructure/middleware/requireRole.js';
import { validate } from '../../../infrastructure/middleware/validate.js';
import { createWodSchema, wodHistoryQuerySchema } from './validators.js';

const router = Router();
const prisma = new PrismaClient();

function todayDate(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

router.post('/wod', authMiddleware, requireRole('COACH', 'ADMIN'), validate({ body: createWodSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true, ownedGymId: true, gymId: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const gymId = user.ownedGymId || user.gymId;
    if (!gymId) return res.status(400).json({ error: 'Coach not associated with a gym' });

    const date = req.body.date ? new Date(req.body.date) : todayDate();

    const wod = await prisma.wod.create({
      data: {
        gymId,
        coachId: user.id,
        name: req.body.name,
        description: req.body.description,
        exercises: req.body.exercises as Prisma.InputJsonValue[],
        difficulty: req.body.difficulty,
        date,
      },
      include: {
        coach: { select: { id: true, email: true, profile: true } },
      },
    });

    res.status(201).json(wod);
  } catch (error: any) {
    if (error.code === 'P2002') {
      return res.status(409).json({ error: 'A WOD already exists for this gym today. Delete it first or update the date.' });
    }
    next(error);
  }
});

router.get('/wod/today', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true, gymId: true, ownedGymId: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const gymId = user.gymId || user.ownedGymId;
    if (!gymId) return res.json({ wod: null });

    const wod = await prisma.wod.findUnique({
      where: { gymId_date: { gymId, date: todayDate() } },
      include: {
        coach: { select: { id: true, email: true, profile: true } },
      },
    });

    res.json({ wod });
  } catch (error) {
    next(error);
  }
});

router.get('/wod/history', authMiddleware, validate({ query: wodHistoryQuerySchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true, gymId: true, ownedGymId: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const gymId = user.gymId || user.ownedGymId;
    if (!gymId) return res.json({ data: [], nextCursor: null });

    const { cursor, limit } = req.query as any;

    const wods = await prisma.wod.findMany({
      where: { gymId },
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      take: limit,
      orderBy: { date: 'desc' },
      include: {
        coach: { select: { id: true, email: true, profile: true } },
      },
    });

    const nextCursor = wods.length === limit ? wods[wods.length - 1]?.id : null;
    res.json({ data: wods, nextCursor });
  } catch (error) {
    next(error);
  }
});

export default router;
