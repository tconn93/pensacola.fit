/**
 * Progress & Check-in routes.
 * GET   /api/progress                     — progress history
 * POST  /api/progress                      — log progress entry
 * POST  /api/progress/check-in             — submit weekly check-in
 * GET   /api/progress/report              — current weekly report (auto-computed)
 * POST  /api/progress/report/generate     — generate weekly report (coach only)
 * GET   /api/progress/report/:clientId/latest — latest report for a client
 */
import { Router } from 'express';
import type { Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware, type AuthRequest } from '../../../infrastructure/middleware/auth.js';
import { requireRole } from '../../../infrastructure/middleware/requireRole.js';
import { validate } from '../../../infrastructure/middleware/validate.js';
import { auditLog } from '../../../infrastructure/middleware/audit.js';
import { logProgressSchema, submitCheckInSchema, generateReportSchema, updateCheckinCadenceSchema, checkinStatusQuerySchema } from './validators.js';

const router = Router();
const prisma = new PrismaClient();

router.get('/progress', authMiddleware, auditLog('READ_PROGRESS', 'Progress'), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const limit = Math.min(Number(req.query.limit) || 30, 100);
    const entries = await prisma.progress.findMany({
      where: { userId: user.id },
      orderBy: { date: 'desc' },
      take: limit,
    });

    res.json(entries);
  } catch (error) {
    next(error);
  }
});

router.post('/progress', authMiddleware, validate({ body: logProgressSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const date = req.body.date ? new Date(req.body.date) : new Date();

    const entry = await prisma.progress.upsert({
      where: { userId_date: { userId: user.id, date } },
      update: req.body,
      create: {
        userId: user.id,
        date,
        weight: req.body.weight,
        bodyFat: req.body.bodyFat,
        measurements: req.body.measurements,
        notes: req.body.notes,
      },
    });

    res.status(201).json(entry);
  } catch (error) {
    next(error);
  }
});

router.post('/progress/check-in', authMiddleware, validate({ body: submitCheckInSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true, coachId: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (!user.coachId) return res.status(400).json({ error: 'No coach assigned' });

    const weekStart = new Date(req.body.weekStart);

    const checkIn = await prisma.checkIn.upsert({
      where: { clientId_weekStart: { clientId: user.id, weekStart } },
      update: {
        overallFeeling: req.body.overallFeeling,
        energyLevel: req.body.energyLevel,
        sleepQuality: req.body.sleepQuality,
        stressLevel: req.body.stressLevel,
        appetite: req.body.appetite,
        adherenceNotes: req.body.adherenceNotes,
        wins: req.body.wins,
        struggles: req.body.struggles,
        isCompleted: true,
      },
      create: {
        clientId: user.id,
        coachId: user.coachId,
        date: new Date(),
        weekStart,
        ...req.body,
        isCompleted: true,
      },
    });

    res.status(201).json(checkIn);
  } catch (error) {
    next(error);
  }
});

// ─── CHECK-IN STATUS (client-facing) ──────────

router.get('/checkin-status', authMiddleware, auditLog('VIEW_CHECKIN', 'CheckIn'), validate({ query: checkinStatusQuerySchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true, role: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    // If coach requests specific client, verify relationship
    let targetClientId = user.id;
    if (req.query.clientId && user.role === 'COACH') {
      const rel = await prisma.coachClient.findUnique({
        where: { coachId_clientId: { coachId: user.id, clientId: req.query.clientId as string } },
      });
      if (!rel) return res.status(403).json({ error: 'Not assigned to this client' });
      targetClientId = req.query.clientId as string;
    }

    // Get CoachClient relationship for cadence
    const coachRel = await prisma.coachClient.findFirst({
      where: { clientId: targetClientId, status: 'active' },
      select: { checkinCadenceDays: true, lastCheckinReminderAt: true },
    });

    const cadenceDays = coachRel?.checkinCadenceDays ?? 7;

    // Get all check-ins for streak calculation
    const checkIns = await prisma.checkIn.findMany({
      where: { clientId: targetClientId, isCompleted: true },
      orderBy: { weekStart: 'desc' },
      select: { weekStart: true, date: true },
    });

    // Calculate consecutive weekly streak
    let streak = 0;
    const now = new Date();
    // Get current week's Monday as the reference point
    const thisMonday = new Date(now);
    thisMonday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    thisMonday.setHours(0, 0, 0, 0);

    for (let i = 0; i < checkIns.length; i++) {
      const expectedWeek = new Date(thisMonday);
      expectedWeek.setDate(expectedWeek.getDate() - i * 7);
      const checkInWeek = new Date(checkIns[i].weekStart);
      checkInWeek.setHours(0, 0, 0, 0);
      if (checkInWeek.getTime() === expectedWeek.getTime()) {
        streak++;
      } else if (checkInWeek.getTime() < expectedWeek.getTime()) {
        // Gap found — stop counting
        break;
      }
      // If checkInWeek > expectedWeek, skip and continue (shouldn't happen with desc ordering)
    }

    // Calculate next due date
    const lastCheckIn = checkIns[0] ?? null;
    const msInDay = 24 * 60 * 60 * 1000;
    const daysSinceLast = lastCheckIn
      ? Math.floor((now.getTime() - lastCheckIn.date.getTime()) / msInDay)
      : null;
    const isOverdue = daysSinceLast !== null && daysSinceLast > cadenceDays;

    let nextCheckinDue: Date | null = null;
    if (lastCheckIn) {
      nextCheckinDue = new Date(lastCheckIn.date);
      nextCheckinDue.setDate(nextCheckinDue.getDate() + cadenceDays);
    }

    res.json({
      cadenceDays,
      lastCheckinDate: lastCheckIn?.date ?? null,
      daysSinceLastCheckin: daysSinceLast,
      nextCheckinDue,
      isOverdue,
      streak,
      totalCheckIns: checkIns.length,
      reminderSent: !!coachRel?.lastCheckinReminderAt,
    });
  } catch (error) {
    next(error);
  }
});

router.get('/progress/report', authMiddleware, auditLog('VIEW_REPORT', 'WeeklyReport'), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const now = new Date();
    const monday = new Date(now);
    monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    monday.setHours(0, 0, 0, 0);

    const report = await prisma.weeklyReport.findUnique({
      where: { clientId_weekStart: { clientId: user.id, weekStart: monday } },
    });

    // Auto-compute if no report exists
    if (!report) {
      const [workoutsCompleted, habitsCompleted, nutritionLogs] = await Promise.all([
        prisma.workoutSession.count({ where: { userId: user.id, date: { gte: monday } } }),
        prisma.habitLog.count({ where: { userId: user.id, date: { gte: monday }, isComplete: true } }),
        prisma.dailyNutritionLog.count({ where: { userId: user.id, date: { gte: monday } } }),
      ]);

      return res.json({
        clientId: user.id,
        weekStart: monday,
        workoutsCompleted,
        habitsCompleted,
        nutritionLogs,
        note: 'Auto-computed, no saved report yet.',
      });
    }

    res.json(report);
  } catch (error) {
    next(error);
  }
});

// ─── WEEKLY REPORT GENERATION ──────────────────

router.post('/progress/report/generate', authMiddleware, requireRole('COACH', 'ADMIN'), validate({ body: generateReportSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const coach = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!coach) return res.status(404).json({ error: 'Coach not found' });

    const { clientId, weekStart: weekStartStr, coachNotes } = req.body;

    // Verify coach-client relationship
    const relationship = await prisma.coachClient.findUnique({
      where: { coachId_clientId: { coachId: coach.id, clientId } },
    });
    if (!relationship) {
      return res.status(403).json({ error: 'You are not assigned to this client' });
    }

    // Calculate week boundaries (Monday 00:00 to Sunday 23:59)
    const weekStart = weekStartStr ? new Date(weekStartStr) : new Date();
    weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
    weekStart.setHours(0, 0, 0, 0);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 7);

    // Gather data for the week
    const [
      workoutsCompleted,
      workoutsAssigned,
      habitsCompleted,
      habitsAssigned,
      nutritionLogs,
      weightEntries,
    ] = await Promise.all([
      prisma.workoutSession.count({
        where: { userId: clientId, date: { gte: weekStart, lt: weekEnd } },
      }),
      prisma.workoutPlan.count({
        where: { userId: clientId },
      }),
      prisma.habitLog.count({
        where: { userId: clientId, date: { gte: weekStart, lt: weekEnd }, isComplete: true },
      }),
      prisma.habitAssignment.count({
        where: { clientId, isActive: true },
      }),
      prisma.dailyNutritionLog.count({
        where: { userId: clientId, date: { gte: weekStart, lt: weekEnd } },
      }),
      prisma.progress.findMany({
        where: { userId: clientId, date: { gte: weekStart, lt: weekEnd } },
        orderBy: { date: 'asc' },
        select: { weight: true, date: true },
      }),
    ]);

    // Calculate compliance rate
    const totalAssigned = workoutsAssigned + habitsAssigned;
    const totalCompleted = workoutsCompleted + habitsCompleted;
    const complianceRate = totalAssigned > 0 ? Math.round((totalCompleted / totalAssigned) * 100) : null;

    // Calculate weight trend
    const weights = weightEntries.filter((e) => e.weight !== null) as { weight: number; date: Date }[];
    let weightChange: number | null = null;
    if (weights.length >= 2) {
      weightChange = weights[weights.length - 1].weight - weights[0].weight;
    }

    // Calculate nutrition score (simple: % of days with nutrition logs)
    const nutritionScore = Math.min(100, Math.round((nutritionLogs / 7) * 100));

    // Generate summary text
    const trendDirection = weightChange === null ? 'No weight data' : weightChange < 0 ? `Down ${Math.abs(weightChange).toFixed(1)}kg` : weightChange > 0 ? `Up ${weightChange.toFixed(1)}kg` : 'Stable weight';
    const summary = [
      `Completed ${workoutsCompleted} of ${workoutsAssigned} assigned workouts (${complianceRate ?? 0}% compliance).`,
      `Completed ${habitsCompleted} of ${habitsAssigned} daily habits.`,
      `Nutrition score: ${nutritionScore}/100.`,
      `Weight trend: ${trendDirection}.`,
    ].join(' ');

    // Upsert weekly report
    const report = await prisma.weeklyReport.upsert({
      where: { clientId_weekStart: { clientId, weekStart } },
      update: {
        coachId: coach.id,
        workoutsCompleted,
        workoutsAssigned,
        habitsCompleted,
        habitsAssigned,
        complianceRate,
        weightChange,
        nutritionScore,
        summary,
        coachFeedback: coachNotes || undefined,
      },
      create: {
        clientId,
        coachId: coach.id,
        weekStart,
        workoutsCompleted,
        workoutsAssigned,
        habitsCompleted,
        habitsAssigned,
        complianceRate,
        weightChange,
        nutritionScore,
        summary,
        coachFeedback: coachNotes || undefined,
      },
    });

    res.status(201).json({ report, message: 'Weekly report generated' });
  } catch (error) {
    next(error);
  }
});

router.get('/progress/report/:clientId/latest', authMiddleware, auditLog('VIEW_REPORT', 'WeeklyReport', (req) => req.params.clientId), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true, role: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const { clientId } = req.params;

    // Clients can only see their own reports; coaches can see their clients
    if (user.role === 'CLIENT' && user.id !== clientId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }
    if (user.role === 'COACH') {
      const relationship = await prisma.coachClient.findUnique({
        where: { coachId_clientId: { coachId: user.id, clientId } },
      });
      if (!relationship) {
        return res.status(403).json({ error: 'You are not assigned to this client' });
      }
    }

    const report = await prisma.weeklyReport.findFirst({
      where: { clientId },
      orderBy: { weekStart: 'desc' },
    });

    if (!report) {
      return res.json({ report: null, message: 'No reports yet' });
    }

    res.json({ report });
  } catch (error) {
    next(error);
  }
});

// ─── CHECK-IN CADENCE ──────────────────────────

router.put('/coaches/:coachId/clients/:clientId/checkin-cadence', authMiddleware, requireRole('COACH', 'ADMIN'), validate({ body: updateCheckinCadenceSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const coach = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!coach) return res.status(404).json({ error: 'Coach not found' });
    if (coach.id !== req.params.coachId) return res.status(403).json({ error: 'Unauthorized' });

    const { clientId } = req.params;
    const { checkinCadenceDays } = req.body;

    const relationship = await prisma.coachClient.findUnique({
      where: { coachId_clientId: { coachId: coach.id, clientId } },
    });
    if (!relationship) return res.status(404).json({ error: 'Client relationship not found' });

    const updated = await prisma.coachClient.update({
      where: { id: relationship.id },
      data: { checkinCadenceDays },
    });

    res.json({ message: 'Check-in cadence updated', checkinCadenceDays: updated.checkinCadenceDays });
  } catch (error) {
    next(error);
  }
});

router.get('/coaches/:coachId/checkin-compliance', authMiddleware, requireRole('COACH', 'ADMIN'), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const coach = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!coach) return res.status(404).json({ error: 'Coach not found' });
    if (coach.id !== req.params.coachId) return res.status(403).json({ error: 'Unauthorized' });

    // Get all active client relationships for this coach
    const relationships = await prisma.coachClient.findMany({
      where: { coachId: coach.id, status: 'active' },
      select: {
        clientId: true,
        checkinCadenceDays: true,
        lastCheckinReminderAt: true,
        client: { select: { profile: true, email: true } },
      },
    });

    // For each relationship, find the most recent check-in date
    const now = new Date();
    const msInDay = 24 * 60 * 60 * 1000;

    const compliance = await Promise.all(
      relationships.map(async (rel) => {
        const lastCheckIn = await prisma.checkIn.findFirst({
          where: { clientId: rel.clientId },
          orderBy: { date: 'desc' },
          select: { date: true },
        });

        const clientName =
          (rel.client.profile as Record<string, unknown> | null)?.name ||
          rel.client.email;

        const daysSinceLastCheckin = lastCheckIn
          ? Math.floor((now.getTime() - lastCheckIn.date.getTime()) / msInDay)
          : null;

        const cadenceDays = rel.checkinCadenceDays || 7;
        const isOverdue = daysSinceLastCheckin !== null && daysSinceLastCheckin > cadenceDays;

        return {
          clientId: rel.clientId,
          clientName,
          lastCheckinDate: lastCheckIn?.date || null,
          daysSinceLastCheckin,
          cadenceDays,
          isOverdue,
          reminderSent: !!rel.lastCheckinReminderAt,
        };
      }),
    );

    res.json(compliance);
  } catch (error) {
    next(error);
  }
});

export default router;
