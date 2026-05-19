/**
 * Exercise library routes.
 * GET    /api/exercises      — search/filter exercise library
 * GET    /api/exercises/:id  — exercise detail with video
 * POST   /api/exercises      — coach creates custom exercise
 * PUT    /api/exercises/:id  — update exercise
 */
import { Router } from 'express';
import type { Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware, type AuthRequest } from '../../../infrastructure/middleware/auth.js';
import { requireRole } from '../../../infrastructure/middleware/requireRole.js';
import { validate } from '../../../infrastructure/middleware/validate.js';
import { createExerciseSchema, updateExerciseSchema, searchExercisesSchema } from './validators.js';

const router = Router();
const prisma = new PrismaClient();

router.get('/exercises', authMiddleware, validate({ query: searchExercisesSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { query, muscleGroups, difficulty, cursor, limit } = req.query as any;

    const where: any = { isCustom: false };

    if (query) where.name = { contains: query, mode: 'insensitive' };
    if (muscleGroups) where.muscleGroups = { hasSome: muscleGroups.split(',').filter(Boolean) };
    if (difficulty) where.difficulty = difficulty;

    const records = await prisma.exercise.findMany({
      where,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      take: limit,
      orderBy: { name: 'asc' },
    });

    const nextCursor = records.length === limit ? records[records.length - 1].id : null;
    res.json({ data: records, nextCursor });
  } catch (error) {
    next(error);
  }
});

router.get('/exercises/:id', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const exercise = await prisma.exercise.findUnique({ where: { id: req.params.id } });
    if (!exercise) return res.status(404).json({ error: 'Exercise not found' });
    res.json(exercise);
  } catch (error) {
    next(error);
  }
});

router.post('/exercises', authMiddleware, requireRole('COACH', 'ADMIN'), validate({ body: createExerciseSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const exercise = await prisma.exercise.create({
      data: {
        ...req.body,
        isCustom: true,
        coachId: user.id,
      },
    });
    res.status(201).json(exercise);
  } catch (error) {
    next(error);
  }
});

router.put('/exercises/:id', authMiddleware, requireRole('COACH', 'ADMIN'), validate({ body: updateExerciseSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const exercise = await prisma.exercise.update({
      where: { id: req.params.id },
      data: req.body,
    });
    res.json(exercise);
  } catch (error) {
    next(error);
  }
});

export default router;
