/**
 * User/Auth routes.
 * Auth: signup, verify. User profile: me, onboard, update.
 * Coach: client list, assign client, client overview.
 */
import { Router } from 'express';
import type { Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { Queue } from 'bullmq';
import admin from 'firebase-admin';
import pino from 'pino';

import { authMiddleware, type AuthRequest } from '../../../infrastructure/middleware/auth.js';
import { requireRole } from '../../../infrastructure/middleware/requireRole.js';
import { validate } from '../../../infrastructure/middleware/validate.js';
import {
  signupSchema,
  verifySchema,
  onboardInputSchema,
  updateProfileSchema,
  assignClientSchema,
} from './validators.js';
import { PrismaUserAdapter } from '../infrastructure/adapters/PrismaUserAdapter.js';
import { PrismaOutboxAdapter } from '../infrastructure/adapters/PrismaOutboxAdapter.js';
import { OnboardUserUseCase } from '../application/use-cases/OnboardUserUseCase.js';
import { sagaQueue } from '../../../infrastructure/bullmq/SagaQueue.js';

const router = Router();
const prisma = new PrismaClient();
const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

const userRepo = new PrismaUserAdapter(prisma);
const outboxRepo = new PrismaOutboxAdapter(prisma);
const onboardUseCase = new OnboardUserUseCase(userRepo, outboxRepo, prisma);

// ─── AUTH ───────────────────────────────────────

router.post('/auth/signup', validate({ body: signupSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { email, password, role, name } = req.body;

    const userRecord = await admin.auth().createUser({ email, password });

    await prisma.user.upsert({
      where: { firebaseUid: userRecord.uid },
      update: {},
      create: {
        firebaseUid: userRecord.uid,
        email: userRecord.email!,
        role,
        profile: name ? { name } : {},
      },
    });

    logger.info({ uid: userRecord.uid }, 'User signed up');
    res.status(201).json({
      uid: userRecord.uid,
      email: userRecord.email,
      message: 'User created successfully. Proceed to onboard profile.',
    });
  } catch (error: any) {
    if (error.code === 'auth/email-already-exists') {
      return res.status(409).json({ error: 'Email already in use' });
    }
    next(error);
  }
});

router.post('/auth/verify', validate({ body: verifySchema }), async (req: AuthRequest, res: Response) => {
  try {
    const { idToken } = req.body;
    const decodedToken = await admin.auth().verifyIdToken(idToken);
    res.json({
      uid: decodedToken.uid,
      email: decodedToken.email,
      emailVerified: decodedToken.email_verified,
    });
  } catch (error: any) {
    res.status(401).json({ error: error.message || 'Invalid token' });
  }
});

// ─── USER PROFILE ───────────────────────────────

router.post('/users/onboard', authMiddleware, validate({ body: onboardInputSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) {
      return res.status(401).json({ error: 'No user in token' });
    }
    const { profile } = req.body;
    const result = await onboardUseCase.execute(req.user.uid, profile);
    res.json(result);

    if (result.success && result.outboxEventId) {
      await sagaQueue.add('process', { outboxEventId: result.outboxEventId }, {
        jobId: result.outboxEventId,
      });
      logger.info({ outboxEventId: result.outboxEventId }, 'Saga job queued');
    }
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: error.issues });
    }
    next(error);
  }
});

router.get('/users/me', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) {
      return res.status(401).json({ error: 'No user in token' });
    }
    const user = await prisma.user.findUnique({
      where: { firebaseUid: req.user.uid },
      select: {
        id: true,
        firebaseUid: true,
        email: true,
        role: true,
        profile: true,
        tags: true,
        isActive: true,
        gymId: true,
        teamId: true,
        coachId: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(user);
  } catch (error) {
    next(error);
  }
});

router.patch('/users/me', authMiddleware, validate({ body: updateProfileSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) {
      return res.status(401).json({ error: 'No user in token' });
    }
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { profile: true } });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const existingProfile = (user.profile as Record<string, unknown>) || {};
    const updatedProfile = { ...existingProfile, ...req.body };

    await prisma.user.update({
      where: { firebaseUid: req.user.uid },
      data: { profile: updatedProfile },
    });

    res.json({ message: 'Profile updated', profile: updatedProfile });
  } catch (error) {
    next(error);
  }
});

// ─── COACH CLIENT MANAGEMENT ────────────────────

router.get('/coaches/:coachId/clients', authMiddleware, requireRole('COACH', 'ADMIN'), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { coachId } = req.params;
    const cursor = req.query.cursor as string | undefined;
    const limit = Math.min(Number(req.query.limit) || 20, 100);

    const clients = await prisma.coachClient.findMany({
      where: { coachId },
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      take: limit,
      include: {
        client: {
          select: {
            id: true,
            email: true,
            profile: true,
            tags: true,
            isActive: true,
            createdAt: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const nextCursor = clients.length === limit ? clients[clients.length - 1].id : null;
    res.json({ data: clients, nextCursor });
  } catch (error) {
    next(error);
  }
});

router.post('/coaches/:coachId/clients', authMiddleware, requireRole('COACH', 'ADMIN'), validate({ body: assignClientSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { coachId } = req.params;
    const { clientEmail, status, notes } = req.body;

    const client = await prisma.user.findUnique({ where: { email: clientEmail }, select: { id: true } });
    if (!client) {
      return res.status(404).json({ error: 'Client not found' });
    }

    const assignment = await prisma.coachClient.upsert({
      where: { coachId_clientId: { coachId, clientId: client.id } },
      update: { status, notes },
      create: { coachId, clientId: client.id, status, notes },
    });

    res.status(201).json(assignment);
  } catch (error) {
    next(error);
  }
});

router.get('/coaches/:coachId/clients/:clientId/overview', authMiddleware, requireRole('COACH', 'ADMIN'), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { clientId } = req.params;

    const [profile, recentSessions, recentCheckIns, recentFoodEntries, habitStreaks] = await Promise.all([
      prisma.user.findUnique({ where: { id: clientId }, select: { id: true, email: true, profile: true, tags: true } }),
      prisma.workoutSession.findMany({ where: { userId: clientId }, orderBy: { date: 'desc' }, take: 5 }),
      prisma.checkIn.findMany({ where: { clientId }, orderBy: { date: 'desc' }, take: 4 }),
      prisma.foodEntry.findMany({ where: { userId: clientId }, orderBy: { date: 'desc' }, take: 5 }),
      prisma.habitStreak.findMany({ where: { userId: clientId } }),
    ]);

    res.json({
      profile,
      recentSessions,
      recentCheckIns,
      recentFoodEntries,
      habitStreaks,
    });
  } catch (error) {
    next(error);
  }
});

// ─── RIGHT-TO-DELETION (GDPR Article 17) ───────────

router.post('/user/delete-my-data', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) {
      return res.status(401).json({ error: 'No user in token' });
    }

    const user = await prisma.user.findUnique({
      where: { firebaseUid: req.user.uid },
      select: { id: true, role: true },
    });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Only allow CLIENT and COACH roles to self-delete
    if (user.role === 'ADMIN') {
      return res.status(400).json({ error: 'Admin accounts must be deleted via admin panel' });
    }

    // Queue the actual deletion to BullMQ (heavy operation — don't block the request)
    const deletionQueue = new Queue('data-deletion', {
      connection: { url: process.env.REDIS_URL! },
      prefix: 'fit',
      defaultJobOptions: {
        removeOnComplete: 10,
        removeOnFail: 50,
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
      },
    });

    const job = await deletionQueue.add('delete-user-data', {
      userId: user.id,
      requestedBy: user.id,
      reason: 'Self-service deletion request',
    });

    const confirmationCode = job.id || 'pending';

    logger.info({ userId: user.id, jobId: job.id }, 'Data deletion job queued');

    // Log the deletion request
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'DELETE_USER_DATA_REQUESTED',
        resource: 'User',
        resourceId: user.id,
        ipAddress: req.ip || req.socket.remoteAddress || 'unknown',
        userAgent: req.headers['user-agent'] as string || null,
        metadata: { confirmationCode },
      },
    });

    res.status(202).json({
      message: 'Data deletion request received. Your data will be deleted shortly.',
      confirmationCode,
    });
  } catch (error) {
    next(error);
  }
});

router.post('/admin/delete-user-data', authMiddleware, requireRole('ADMIN'), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) {
      return res.status(401).json({ error: 'No user in token' });
    }

    const adminUser = await prisma.user.findUnique({
      where: { firebaseUid: req.user.uid },
      select: { id: true },
    });
    if (!adminUser) {
      return res.status(404).json({ error: 'Admin user not found' });
    }

    const { userId, reason } = req.body as { userId: string; reason: string };

    if (!userId || !reason) {
      return res.status(400).json({ error: 'userId and reason are required' });
    }

    const targetUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true },
    });
    if (!targetUser) {
      return res.status(404).json({ error: 'Target user not found' });
    }

    // Log the admin-initiated deletion
    await prisma.auditLog.create({
      data: {
        userId: adminUser.id,
        action: 'DELETE_USER_DATA_REQUESTED_ADMIN',
        resource: 'User',
        resourceId: userId,
        ipAddress: req.ip || req.socket.remoteAddress || 'unknown',
        userAgent: req.headers['user-agent'] as string || null,
        metadata: { reason, initiatedBy: adminUser.id },
      },
    });

    // Import and execute the deletion immediately for admin-initiated requests
    const { deleteUserData } = await import('../../../infrastructure/data-deletion.js');
    const result = await deleteUserData(userId, prisma);

    res.json({
      message: `User data deleted for ${targetUser.email}. The user record has been anonymized.`,
      result,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
