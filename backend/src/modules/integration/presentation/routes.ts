/**
 * Integration routes (Apple Health, Google Fit, etc.).
 * GET     /api/integrations                    — user's connected integrations
 * POST    /api/integrations/:provider/connect  — connect
 * DELETE  /api/integrations/:provider          — disconnect
 * POST    /api/integrations/:provider/sync     — trigger sync
 */
import { Router } from 'express';
import type { Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import pino from 'pino';

import { authMiddleware, type AuthRequest } from '../../../infrastructure/middleware/auth.js';
import { validate } from '../../../infrastructure/middleware/validate.js';
import { connectIntegrationSchema, syncDataSchema, integrationDataQuerySchema } from './validators.js';

const router = Router();
const prisma = new PrismaClient();
const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

router.get('/integrations', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const integrations = await prisma.integration.findMany({
      where: { userId: user.id },
      select: {
        id: true,
        provider: true,
        providerUserId: true,
        isActive: true,
        lastSyncAt: true,
        createdAt: true,
        updatedAt: true,
        // Exclude sensitive tokens from response
      },
    });

    res.json(integrations);
  } catch (error) {
    next(error);
  }
});

router.post('/integrations/:provider/connect', authMiddleware, validate({ body: connectIntegrationSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const { provider } = req.params;
    const validProviders = ['APPLE_HEALTH', 'GOOGLE_FIT', 'GARMIN', 'FITBIT', 'WITHINGS', 'MYFITNESSPAL', 'ZAPIER'];
    if (!validProviders.includes(provider)) {
      return res.status(400).json({ error: `Invalid provider. Valid: ${validProviders.join(', ')}` });
    }

    const integration = await prisma.integration.upsert({
      where: { userId_provider: { userId: user.id, provider: provider as any } },
      create: {
        userId: user.id,
        provider: provider as any,
        accessToken: req.body.accessToken,
        refreshToken: req.body.refreshToken,
        providerUserId: req.body.providerUserId,
        settings: req.body.settings,
        isActive: true,
      },
      update: {
        accessToken: req.body.accessToken,
        refreshToken: req.body.refreshToken,
        providerUserId: req.body.providerUserId,
        settings: req.body.settings,
        isActive: true,
      },
    });

    logger.info({ userId: user.id, provider }, 'Integration connected');
    res.status(201).json(integration);
  } catch (error) {
    next(error);
  }
});

router.delete('/integrations/:provider', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    await prisma.integration.update({
      where: { userId_provider: { userId: user.id, provider: req.params.provider as any } },
      data: { isActive: false },
    });

    res.json({ message: 'Integration disconnected' });
  } catch (error) {
    next(error);
  }
});

router.post('/integrations/:provider/sync', authMiddleware, validate({ body: syncDataSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const { provider } = req.params;
    const validProviders = ['APPLE_HEALTH', 'GOOGLE_FIT', 'GARMIN', 'FITBIT', 'WITHINGS', 'MYFITNESSPAL', 'ZAPIER'];
    if (!validProviders.includes(provider)) {
      return res.status(400).json({ error: `Invalid provider. Valid: ${validProviders.join(', ')}` });
    }

    const integration = await prisma.integration.findUnique({
      where: { userId_provider: { userId: user.id, provider: provider as any } },
    });

    if (!integration || !integration.isActive) {
      return res.status(404).json({ error: 'Integration not found or inactive' });
    }

    const { steps, weightKg, activeEnergyBurnedKcal, heartRateAvg, sleepMinutes, workouts } = req.body;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Deduplicate: check if we already have data for this date/provider
    const existingProgress = await prisma.progress.findUnique({
      where: { userId_date: { userId: user.id, date: today } },
    });

    // Build measurements JSON from incoming data
    const incomingMeasurements: Record<string, unknown> = {};
    if (steps !== undefined) incomingMeasurements.steps = steps;
    if (activeEnergyBurnedKcal !== undefined) incomingMeasurements.activeEnergyBurnedKcal = activeEnergyBurnedKcal;
    if (heartRateAvg !== undefined) incomingMeasurements.heartRateAvg = heartRateAvg;
    if (sleepMinutes !== undefined) incomingMeasurements.sleepMinutes = sleepMinutes;
    if (workouts?.length) incomingMeasurements.workouts = workouts;

    // Merge with existing measurements if present
    const mergedMeasurements: any = existingProgress?.measurements
      ? { ...(existingProgress.measurements as any), ...incomingMeasurements }
      : incomingMeasurements;

    // Upsert Progress entry
    await prisma.progress.upsert({
      where: { userId_date: { userId: user.id, date: today } },
      create: {
        userId: user.id,
        date: today,
        weight: weightKg ?? undefined,
        measurements: mergedMeasurements,
        notes: `Synced from ${provider}`,
      },
      update: {
        weight: weightKg ?? existingProgress?.weight ?? undefined,
        measurements: mergedMeasurements,
        notes: existingProgress?.notes
          ? `${existingProgress.notes}; Synced from ${provider}`
          : `Synced from ${provider}`,
      },
    });

    // Log steps to HabitLog if user has a STEPS habit assignment
    if (steps !== undefined && steps > 0) {
      const stepsAssignment = await prisma.habitAssignment.findFirst({
        where: {
          clientId: user.id,
          isActive: true,
          habit: { category: 'STEPS' },
        },
        include: { habit: true },
      });

      if (stepsAssignment) {
        const stepsCompleted = steps >= stepsAssignment.habit.targetValue;
        await prisma.habitLog.upsert({
          where: { assignmentId_date: { assignmentId: stepsAssignment.id, date: today } },
          create: {
            assignmentId: stepsAssignment.id,
            userId: user.id,
            date: today,
            value: steps,
            isComplete: stepsCompleted,
            notes: `Synced from ${provider}`,
          },
          update: {
            value: steps,
            isComplete: stepsCompleted,
          },
        });
      }
    }

    // Log sleep to HabitLog if user has a SLEEP habit assignment
    if (sleepMinutes !== undefined && sleepMinutes > 0) {
      const sleepAssignment = await prisma.habitAssignment.findFirst({
        where: {
          clientId: user.id,
          isActive: true,
          habit: { category: 'SLEEP' },
        },
        include: { habit: true },
      });

      if (sleepAssignment) {
        const sleepHours = sleepMinutes / 60;
        const sleepCompleted = sleepHours >= sleepAssignment.habit.targetValue;
        await prisma.habitLog.upsert({
          where: { assignmentId_date: { assignmentId: sleepAssignment.id, date: today } },
          create: {
            assignmentId: sleepAssignment.id,
            userId: user.id,
            date: today,
            value: sleepHours,
            isComplete: sleepCompleted,
            notes: `Synced from ${provider}`,
          },
          update: {
            value: sleepHours,
            isComplete: sleepCompleted,
          },
        });
      }
    }

    // Update integration last sync timestamp
    await prisma.integration.update({
      where: { id: integration.id },
      data: { lastSyncAt: new Date() },
    });

    logger.info({ userId: user.id, provider, steps, weightKg }, 'Health data synced');
    res.json({
      message: `Health data synced for ${provider}`,
      syncedMetrics: {
        steps: steps !== undefined,
        weight: weightKg !== undefined,
        activeEnergy: activeEnergyBurnedKcal !== undefined,
        heartRate: heartRateAvg !== undefined,
        sleep: sleepMinutes !== undefined,
        workouts: workouts?.length ?? 0,
      },
    });
  } catch (error) {
    next(error);
  }
});

router.get('/integrations/:provider/data', authMiddleware, validate({ query: integrationDataQuerySchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const { provider } = req.params;
    const integration = await prisma.integration.findUnique({
      where: { userId_provider: { userId: user.id, provider: provider as any } },
    });

    if (!integration) {
      return res.status(404).json({ error: 'Integration not found' });
    }

    const startDate = req.query.startDate ? new Date(req.query.startDate as string) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const endDate = req.query.endDate ? new Date(req.query.endDate as string) : new Date();

    // Fetch Progress entries for the date range
    const progressEntries = await prisma.progress.findMany({
      where: {
        userId: user.id,
        date: { gte: startDate, lte: endDate },
      },
      orderBy: { date: 'asc' },
      select: {
        date: true,
        weight: true,
        bodyFat: true,
        measurements: true,
      },
    });

    // Build a clean response format for mobile graphs
    const healthData = progressEntries.map((entry) => ({
      date: entry.date.toISOString().split('T')[0],
      weightKg: entry.weight,
      bodyFat: entry.bodyFat,
      ...(entry.measurements as Record<string, unknown> || {}),
    }));

    res.json({
      provider,
      lastSyncAt: integration.lastSyncAt,
      startDate: startDate.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0],
      data: healthData,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
