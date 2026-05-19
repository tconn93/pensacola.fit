/**
 * Habit routes.
 * GET   /api/habits                    — user's assigned habits
 * POST  /api/habits/log                — log habit completion
 * GET   /api/habits/streaks            — habit streaks
 * POST  /api/habits                    — coach creates custom habit
 * POST  /api/habits/:habitId/assign    — coach assigns habit to client(s)
 */
import { Router } from 'express';
import type { Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware, type AuthRequest } from '../../../infrastructure/middleware/auth.js';
import { requireRole } from '../../../infrastructure/middleware/requireRole.js';
import { validate } from '../../../infrastructure/middleware/validate.js';
import { createHabitSchema, logHabitSchema, assignHabitSchema } from './validators.js';

const router = Router();
const prisma = new PrismaClient();

router.get('/habits', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const assignments = await prisma.habitAssignment.findMany({
      where: { clientId: user.id, isActive: true },
      include: { habit: true },
      orderBy: { createdAt: 'desc' },
    });

    res.json(assignments);
  } catch (error) {
    next(error);
  }
});

router.post('/habits/log', authMiddleware, validate({ body: logHabitSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const logDate = req.body.date ? new Date(req.body.date) : new Date();

    const log = await prisma.habitLog.upsert({
      where: { assignmentId_date: { assignmentId: req.body.assignmentId, date: logDate } },
      update: { value: req.body.value, isComplete: req.body.isComplete, notes: req.body.notes },
      create: {
        assignmentId: req.body.assignmentId,
        userId: user.id,
        date: logDate,
        value: req.body.value,
        isComplete: req.body.isComplete,
        notes: req.body.notes,
      },
    });

    // Update streak
    const assignment = await prisma.habitAssignment.findUnique({ where: { id: req.body.assignmentId } });
    if (assignment) {
      const streak = await prisma.habitStreak.upsert({
        where: { userId_habitId: { userId: user.id, habitId: assignment.habitId } },
        update: {
          currentStreak: { increment: 1 },
          lastLogDate: logDate,
        },
        create: {
          userId: user.id,
          habitId: assignment.habitId,
          currentStreak: 1,
          longestStreak: 1,
          lastLogDate: logDate,
        },
      });

      if (streak.currentStreak > streak.longestStreak) {
        await prisma.habitStreak.update({
          where: { id: streak.id },
          data: { longestStreak: streak.currentStreak },
        });
      }
    }

    res.status(201).json(log);
  } catch (error) {
    next(error);
  }
});

router.get('/habits/streaks', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const streaks = await prisma.habitStreak.findMany({
      where: { userId: user.id },
      include: { habit: true },
      orderBy: { currentStreak: 'desc' },
    });

    res.json(streaks);
  } catch (error) {
    next(error);
  }
});

router.post('/habits', authMiddleware, requireRole('COACH', 'ADMIN'), validate({ body: createHabitSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const habit = await prisma.habit.create({
      data: {
        ...req.body,
        isCustom: true,
        coachId: user.id,
      },
    });

    res.status(201).json(habit);
  } catch (error) {
    next(error);
  }
});

router.post('/habits/:habitId/assign', authMiddleware, requireRole('COACH', 'ADMIN'), validate({ body: assignHabitSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const assignments = await Promise.all(
      req.body.clientIds.map((clientId: string) =>
        prisma.habitAssignment.create({
          data: {
            habitId: req.params.habitId,
            coachId: user.id,
            clientId,
            activeFrom: new Date(),
          },
        })
      )
    );

    res.status(201).json(assignments);
  } catch (error) {
    next(error);
  }
});

export default router;
