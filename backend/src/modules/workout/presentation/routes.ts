/**
 * Workout routes.
 * GET    /api/workouts/plans                  — user's plans
 * POST   /api/workouts/plans                  — create plan
 * GET    /api/workouts/plans/:id              — plan detail
 * PUT    /api/workouts/plans/:id              — update plan
 * DELETE /api/workouts/plans/:id              — delete plan
 * POST   /api/workouts/plans/:id/assign       — coach assigns to clients
 * GET    /api/workouts/templates              — browse template library
 * POST   /api/workouts/templates/:id/copy     — copy template to my programs
 * POST   /api/workouts/templates/:id/assign   — copy and assign template to clients
 * POST   /api/workouts/sessions               — log session
 * GET    /api/workouts/sessions               — session history
 * GET    /api/workouts/sessions/:id           — session detail
 * POST   /api/workouts/sessions/:id/photos    — upload form-check photos
 */
import { Router } from 'express';
import type { Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import type { Prisma } from '@prisma/client';
import { authMiddleware, type AuthRequest } from '../../../infrastructure/middleware/auth.js';
import { requireRole } from '../../../infrastructure/middleware/requireRole.js';
import { validate } from '../../../infrastructure/middleware/validate.js';
import { uploadPhoto } from '../../../infrastructure/middleware/upload.js';
import { auditLog } from '../../../infrastructure/middleware/audit.js';
import {
  createPlanSchema,
  updatePlanSchema,
  assignPlanSchema,
  logSessionSchema,
  sessionQuerySchema,
  templateQuerySchema,
  assignTemplateSchema,
} from './validators.js';
import { PrismaWorkoutAdapter } from '../infrastructure/adapters/PrismaWorkoutAdapter.js';
import { redis } from '../../../infrastructure/redis/RedisConnection.js';
import admin from 'firebase-admin';
import pino from 'pino';

const router = Router();
const prisma = new PrismaClient();
const workoutRepo = new PrismaWorkoutAdapter(prisma);
const logger = pino({ level: process.env.LOG_LEVEL || 'info', name: 'workout-routes' });

// ─── WORKOUT PLANS ─────────────────────────────

router.get('/workouts/plans', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true, role: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    // Clients only see published plans; coaches see all statuses
    const where: any = { userId: user.id };
    if (user.role === 'CLIENT') {
      where.status = 'PUBLISHED';
    }
    const plans = await prisma.workoutPlan.findMany({ where, orderBy: { generatedAt: 'desc' } });
    res.json(plans);
  } catch (error) {
    next(error);
  }
});

router.post('/workouts/plans', authMiddleware, validate({ body: createPlanSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true, role: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const plan = await prisma.workoutPlan.create({
      data: {
        userId: user.id,
        name: req.body.name,
        description: req.body.description,
        exercises: req.body.exercises as Prisma.InputJsonValue[],
        schedule: req.body.schedule as Prisma.InputJsonValue,
        isTemplate: user.role === 'COACH' ? req.body.isTemplate : false,
        coachId: user.role === 'COACH' ? user.id : undefined,
      },
    });

    // Invalidate cache
    await redis.del(`cache:workout:${user.id}`);
    res.status(201).json(plan);
  } catch (error) {
    next(error);
  }
});

router.get('/workouts/plans/:id', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const plan = await workoutRepo.findById(req.params.id);
    if (!plan) return res.status(404).json({ error: 'Plan not found' });
    res.json(plan);
  } catch (error) {
    next(error);
  }
});

router.put('/workouts/plans/:id', authMiddleware, validate({ body: updatePlanSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const existing = await prisma.workoutPlan.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'Plan not found' });

    const plan = await prisma.workoutPlan.update({
      where: { id: req.params.id },
      data: {
        ...(req.body.name && { name: req.body.name }),
        ...(req.body.description !== undefined && { description: req.body.description }),
        ...(req.body.exercises && { exercises: req.body.exercises as Prisma.InputJsonValue[] }),
        ...(req.body.schedule && { schedule: req.body.schedule as Prisma.InputJsonValue }),
        ...(req.body.isTemplate !== undefined && { isTemplate: req.body.isTemplate }),
      },
    });
    await redis.del(`cache:workout:${existing.userId}`);
    res.json(plan);
  } catch (error) {
    next(error);
  }
});

router.delete('/workouts/plans/:id', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const existing = await prisma.workoutPlan.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'Plan not found' });

    await prisma.workoutPlan.delete({ where: { id: req.params.id } });
    await redis.del(`cache:workout:${existing.userId}`);
    res.json({ message: 'Plan deleted' });
  } catch (error) {
    next(error);
  }
});

router.post('/workouts/plans/:id/assign', authMiddleware, requireRole('COACH', 'ADMIN'), validate({ body: assignPlanSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const plan = await prisma.workoutPlan.findUnique({ where: { id: req.params.id } });
    if (!plan) return res.status(404).json({ error: 'Plan not found' });

    const assignments = await Promise.all(
      req.body.clientIds.map((clientId: string) =>
        prisma.workoutPlan.create({
          data: {
            userId: clientId,
            name: plan.name,
            description: plan.description,
            exercises: plan.exercises as Prisma.InputJsonValue[],
            schedule: plan.schedule as Prisma.InputJsonValue,
            coachId: plan.coachId || plan.userId,
          },
        }).then(p => {
          redis.del(`cache:workout:${clientId}`);
          return p;
        })
      )
    );

    res.status(201).json({ message: `Plan assigned to ${assignments.length} client(s)`, assignments });
  } catch (error) {
    next(error);
  }
});

// ─── TEMPLATE LIBRARY ──────────────────────────

router.get('/workouts/templates', authMiddleware, validate({ query: templateQuerySchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true, role: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const { category, difficulty, tags, search, cursor, limit } = req.query as any;

    // Build shared filter criteria
    const filters: any = {};
    if (category) filters.category = category;
    if (difficulty) filters.difficulty = difficulty.toUpperCase();

    if (tags && typeof tags === 'string') {
      const tagList = tags.split(',').map((t: string) => t.trim()).filter(Boolean);
      if (tagList.length > 0) filters.tags = { hasSome: tagList };
    }

    // System template branch
    const systemBranch: any = { isSystemTemplate: true, ...filters };
    if (search && typeof search === 'string') {
      systemBranch.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const orBranches: any[] = [systemBranch];

    // Coach's own templates (coaches only)
    if (user.role === 'COACH') {
      const coachBranch: any = { isTemplate: true, coachId: user.id, ...filters };
      if (search && typeof search === 'string') {
        coachBranch.OR = [
          { name: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
        ];
      }
      orBranches.push(coachBranch);
    }

    const where: any = { OR: orBranches };

    const templates = await prisma.workoutPlan.findMany({
      where,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      take: limit,
      orderBy: { generatedAt: 'desc' },
      select: {
        id: true,
        name: true,
        description: true,
        category: true,
        tags: true,
        difficulty: true,
        isTemplate: true,
        isSystemTemplate: true,
        exercises: true,
        schedule: true,
        generatedAt: true,
        coachId: true,
      },
    });

    const nextCursor = templates.length === limit ? templates[templates.length - 1].id : null;
    res.json({ data: templates, nextCursor });
  } catch (error) {
    next(error);
  }
});

router.post('/workouts/templates/:id/copy', authMiddleware, requireRole('COACH', 'ADMIN'), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const template = await prisma.workoutPlan.findUnique({ where: { id: req.params.id } });
    if (!template) return res.status(404).json({ error: 'Template not found' });
    if (!template.isTemplate && !template.isSystemTemplate) {
      return res.status(400).json({ error: 'Plan is not a template' });
    }

    const copied = await prisma.workoutPlan.create({
      data: {
        userId: user.id,
        name: `${template.name} (Copy)`,
        description: template.description,
        exercises: template.exercises as Prisma.InputJsonValue[],
        schedule: template.schedule as Prisma.InputJsonValue,
        coachId: user.id,
        isTemplate: false,
        isSystemTemplate: false,
        category: template.category,
        tags: template.tags,
        status: 'DRAFT',
      },
    });

    res.status(201).json(copied);
  } catch (error) {
    next(error);
  }
});

router.post('/workouts/templates/:id/assign', authMiddleware, requireRole('COACH', 'ADMIN'), validate({ body: assignTemplateSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const template = await prisma.workoutPlan.findUnique({ where: { id: req.params.id } });
    if (!template) return res.status(404).json({ error: 'Template not found' });
    if (!template.isTemplate && !template.isSystemTemplate) {
      return res.status(400).json({ error: 'Plan is not a template' });
    }

    const assignments = await Promise.all(
      req.body.clientIds.map((clientId: string) =>
        prisma.workoutPlan.create({
          data: {
            userId: clientId,
            name: template.name,
            description: template.description,
            exercises: template.exercises as Prisma.InputJsonValue[],
            schedule: template.schedule as Prisma.InputJsonValue,
            coachId: user.id,
            isTemplate: false,
            isSystemTemplate: false,
            category: template.category,
            tags: template.tags,
          },
        }).then(p => {
          redis.del(`cache:workout:${clientId}`);
          return p;
        })
      )
    );

    res.status(201).json({ message: `Template assigned to ${assignments.length} client(s)`, assignments });
  } catch (error) {
    next(error);
  }
});

// ─── WORKOUT SESSIONS ──────────────────────────

router.post('/workouts/sessions', authMiddleware, validate({ body: logSessionSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const session = await prisma.workoutSession.create({
      data: {
        planId: req.body.planId,
        userId: user.id,
        date: req.body.date ? new Date(req.body.date) : new Date(),
        completedExercises: req.body.completedExercises as Prisma.InputJsonValue[],
        duration: req.body.duration,
        notes: req.body.notes,
        rpe: req.body.rpe,
        completedAt: new Date(),
      },
    });
    res.status(201).json(session);
  } catch (error) {
    next(error);
  }
});

router.get('/workouts/sessions', authMiddleware, auditLog('READ_SESSIONS', 'WorkoutSession'), validate({ query: sessionQuerySchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const { cursor, limit, planId } = req.query as any;
    const where: any = { userId: user.id };
    if (planId) where.planId = planId;

    const sessions = await prisma.workoutSession.findMany({
      where,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      take: limit,
      orderBy: { date: 'desc' },
      include: { plan: { select: { id: true, name: true } } },
    });

    const nextCursor = sessions.length === limit ? sessions[sessions.length - 1].id : null;
    res.json({ data: sessions, nextCursor });
  } catch (error) {
    next(error);
  }
});

router.get('/workouts/sessions/:id', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const session = await prisma.workoutSession.findUnique({
      where: { id: req.params.id },
      include: { plan: { select: { id: true, name: true, exercises: true } } },
    });
    if (!session) return res.status(404).json({ error: 'Session not found' });
    res.json(session);
  } catch (error) {
    next(error);
  }
});

router.post('/workouts/sessions/:id/photos', authMiddleware, (req: AuthRequest, res: Response, next: NextFunction) => {
  uploadPhoto(req, res, async (err) => {
    if (err) return res.status(400).json({ error: err.message });
    try {
      if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
      if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
      const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
      if (!user) return res.status(404).json({ error: 'User not found' });

      // Upload to Firebase Storage (handles both photos and videos)
      const bucket = admin.storage().bucket();
      const ext = req.file.mimetype?.startsWith('video/') ? 'mp4' : 'jpg';
      const folder = req.file.mimetype?.startsWith('video/') ? 'form-check-videos' : 'session-photos';
      const fileName = `${folder}/${user.id}/${req.params.id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const file = bucket.file(fileName);

      await file.save(req.file.buffer, {
        metadata: {
          contentType: req.file.mimetype,
        },
        public: true,
      });

      const fileUrl = `https://storage.googleapis.com/${bucket.name}/${fileName}`;
      logger.info({ userId: user.id, sessionId: req.params.id, fileUrl }, 'Session media uploaded');

      await prisma.workoutSession.update({
        where: { id: req.params.id },
        data: { photos: { push: fileUrl } },
      });

      res.json({ photoUrl: fileUrl, message: 'File uploaded' });
    } catch (error) {
      next(error);
    }
  });
});

export default router;
