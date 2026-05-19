/**
 * Data Export Routes.
 *
 * GET /api/export/progress/csv   — CSV of progress history
 * GET /api/export/workouts/csv   — CSV of workout sessions
 * GET /api/export/nutrition/csv  — CSV of food entries
 * GET /api/export/report/pdf     — Polished weekly report PDF
 */
import { Router } from 'express';
import type { Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware, type AuthRequest } from '../../../infrastructure/middleware/auth.js';
import { generateCSV } from '../../../infrastructure/csv-export.js';
// @ts-expect-error - pdfmake has no types
import PdfPrinter from 'pdfmake';

const router = Router();
const prisma = new PrismaClient();

// ─── Helpers ──────────────────────────────────────

/** Resolve the db User from the Firebase token. */
async function resolveUser(req: AuthRequest) {
  if (!req.user?.uid) return null;
  return prisma.user.findUnique({
    where: { firebaseUid: req.user.uid },
    select: { id: true, role: true },
  });
}

/** Validate the target userId against the requesting user's permissions. */
async function authorizeTarget(
  req: AuthRequest,
  targetUserId: string,
): Promise<{ authorized: boolean; error?: string }> {
  const user = await resolveUser(req);
  if (!user) return { authorized: false, error: 'No user in token' };

  // CLIENT can only access own data
  if (user.role === 'CLIENT' && user.id !== targetUserId) {
    return { authorized: false, error: 'You can only export your own data' };
  }

  // COACH can only access assigned clients
  if (user.role === 'COACH') {
    const relationship = await prisma.coachClient.findUnique({
      where: { coachId_clientId: { coachId: user.id, clientId: targetUserId } },
    });
    if (!relationship) {
      return { authorized: false, error: 'You are not assigned to this client' };
    }
  }

  // ADMIN can access any
  return { authorized: true };
}

/** Resolve the target userId; `me` resolves to the authenticated user's ID. */
async function resolveTargetUserId(req: AuthRequest, rawUserId: string): Promise<string | null> {
  if (rawUserId === 'me') {
    const user = await resolveUser(req);
    return user?.id ?? null;
  }
  return rawUserId;
}

/** Parse date query params, defaulting to last 90 days if not provided. */
function getDateRange(query: any) {
  const from = query.from
    ? new Date(query.from)
    : new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
  const to = query.to ? new Date(query.to) : new Date();
  return { from, to };
}

// ─── 1. PROGRESS CSV ─────────────────────────────

router.get(
  '/export/progress/csv',
  authMiddleware,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const rawUserId = req.query.userId as string;
      if (!rawUserId) {
        return res.status(400).json({ error: 'userId query parameter is required' });
      }

      const targetUserId = await resolveTargetUserId(req, rawUserId);
      if (!targetUserId) {
        return res.status(401).json({ error: 'No user in token' });
      }

      const auth = await authorizeTarget(req, targetUserId);
      if (!auth.authorized) {
        return res.status(403).json({ error: auth.error });
      }

      const { from, to } = getDateRange(req.query);

      const entries = await prisma.progress.findMany({
        where: { userId: targetUserId, date: { gte: from, lte: to } },
        orderBy: { date: 'asc' },
      });

      const columns = [
        'Date',
        'Weight (kg)',
        'Body Fat %',
        'Chest (cm)',
        'Waist (cm)',
        'Hips (cm)',
        'Arms (cm)',
        'Thighs (cm)',
        'Notes',
      ];

      const rows = entries.map((e) => {
        const m = e.measurements as Record<string, number> | null;
        return [
          e.date.toISOString().slice(0, 10),
          e.weight ?? '',
          e.bodyFat ?? '',
          m?.chest ?? '',
          m?.waist ?? '',
          m?.hips ?? '',
          m?.arms ?? '',
          m?.thighs ?? '',
          e.notes ?? '',
        ];
      });

      const csv = generateCSV(columns, rows);

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="progress-data.csv"',
      );
      res.send(csv);
    } catch (error) {
      next(error);
    }
  },
);

// ─── 2. WORKOUTS CSV ─────────────────────────────

router.get(
  '/export/workouts/csv',
  authMiddleware,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const rawUserId = req.query.userId as string;
      if (!rawUserId) {
        return res.status(400).json({ error: 'userId query parameter is required' });
      }

      const targetUserId = await resolveTargetUserId(req, rawUserId);
      if (!targetUserId) {
        return res.status(401).json({ error: 'No user in token' });
      }

      const auth = await authorizeTarget(req, targetUserId);
      if (!auth.authorized) {
        return res.status(403).json({ error: auth.error });
      }

      const { from, to } = getDateRange(req.query);

      const sessions = await prisma.workoutSession.findMany({
        where: { userId: targetUserId, date: { gte: from, lte: to } },
        orderBy: { date: 'asc' },
        include: { plan: { select: { name: true, exercises: true } } },
      });

      const columns = [
        'Date',
        'Plan Name',
        'Exercise',
        'Sets Completed',
        'Reps',
        'Weight (kg)',
        'RPE',
        'Duration (min)',
        'Notes',
      ];

      // Each row = one exercise within one session
      const rows: unknown[][] = [];

      for (const session of sessions) {
        const exercises = session.completedExercises as Array<{
          exerciseIndex: number;
          setsCompleted: Array<{ reps?: number; weight?: number }>;
        }>;
        const planExercises = session.plan.exercises as Array<{ name: string }>;

        for (const ex of exercises) {
          const planExName =
            planExercises[ex.exerciseIndex]?.name || `Exercise ${ex.exerciseIndex + 1}`;
          const totalSets = ex.setsCompleted.length;
          const reps = ex.setsCompleted
            .map((s) => s.reps ?? '')
            .filter((r) => r !== '')
            .join('|');
          const weights = ex.setsCompleted
            .map((s) => s.weight ?? '')
            .filter((w) => w !== '')
            .join('|');

          rows.push([
            session.date.toISOString().slice(0, 10),
            session.plan.name,
            planExName,
            totalSets,
            reps,
            weights,
            session.rpe ?? '',
            session.duration ?? '',
            session.notes ?? '',
          ]);
        }

        // If no exercises logged, still emit a row for the session
        if (exercises.length === 0) {
          rows.push([
            session.date.toISOString().slice(0, 10),
            session.plan.name,
            '',
            0,
            '',
            '',
            session.rpe ?? '',
            session.duration ?? '',
            session.notes ?? '',
          ]);
        }
      }

      const csv = generateCSV(columns, rows);

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="workout-data.csv"',
      );
      res.send(csv);
    } catch (error) {
      next(error);
    }
  },
);

// ─── 3. NUTRITION CSV ────────────────────────────

router.get(
  '/export/nutrition/csv',
  authMiddleware,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const rawUserId = req.query.userId as string;
      if (!rawUserId) {
        return res.status(400).json({ error: 'userId query parameter is required' });
      }

      const targetUserId = await resolveTargetUserId(req, rawUserId);
      if (!targetUserId) {
        return res.status(401).json({ error: 'No user in token' });
      }

      const auth = await authorizeTarget(req, targetUserId);
      if (!auth.authorized) {
        return res.status(403).json({ error: auth.error });
      }

      const { from, to } = getDateRange(req.query);

      const entries = await prisma.foodEntry.findMany({
        where: { userId: targetUserId, date: { gte: from, lte: to } },
        orderBy: { date: 'asc' },
      });

      const columns = [
        'Date',
        'Meal Type',
        'Food Name',
        'Calories',
        'Protein (g)',
        'Carbs (g)',
        'Fat (g)',
        'Fiber (g)',
        'Sugar (g)',
        'Sodium (mg)',
      ];

      const rows = entries.map((e) => {
        const macros = (e.macros ?? {}) as Record<string, number>;
        return [
          e.date.toISOString().slice(0, 10),
          e.mealType ?? '',
          e.foodName,
          e.calories ?? '',
          macros.proteinG ?? '',
          macros.carbsG ?? '',
          macros.fatG ?? '',
          e.fiber_g ?? macros.fiberG ?? '',
          e.sugar_g ?? macros.sugarG ?? '',
          e.sodium_mg ?? '',
        ];
      });

      const csv = generateCSV(columns, rows);

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="nutrition-data.csv"',
      );
      res.send(csv);
    } catch (error) {
      next(error);
    }
  },
);

// ─── 4. PDF WEEKLY REPORT ────────────────────────

router.get(
  '/export/report/pdf',
  authMiddleware,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const targetUserId = req.query.userId as string;
      const weekStartStr = req.query.weekStart as string;
      if (!targetUserId) {
        return res.status(400).json({ error: 'userId query parameter is required' });
      }

      const auth = await authorizeTarget(req, targetUserId);
      if (!auth.authorized) {
        return res.status(auth.error === 'No user in token' ? 401 : 403).json({ error: auth.error });
      }

      // Calculate week boundaries
      const weekStart = weekStartStr
        ? new Date(weekStartStr)
        : (() => {
            const now = new Date();
            now.setDate(now.getDate() - ((now.getDay() + 6) % 7));
            now.setHours(0, 0, 0, 0);
            return now;
          })();
      weekStart.setHours(0, 0, 0, 0);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 7);

      // Fetch client and coach info
      const client = await prisma.user.findUnique({
        where: { id: targetUserId },
        select: {
          profile: true,
          email: true,
          gymId: true,
          coachId: true,
        },
      });
      const clientName =
        (client?.profile as Record<string, unknown> | null)?.name as string | undefined ??
        client?.email ??
        'Client';

      let coachName = 'Coach';
      if (client?.coachId) {
        const coach = await prisma.user.findUnique({
          where: { id: client.coachId },
          select: { profile: true, email: true },
        });
        coachName =
          (coach?.profile as Record<string, unknown> | null)?.name as string | undefined ??
          coach?.email ??
          'Coach';
      }

      // Branding colors
      let appName = 'Pensacola.Fit';
      let primaryColor = '#1a73e8';
      if (client?.gymId) {
        const branding = await prisma.brandingConfig.findUnique({
          where: { gymId: client.gymId },
        });
        if (branding) {
          appName = branding.appName;
          primaryColor = branding.primaryColor;
        }
      }

      // ─── Gather data ──────────────────────────

      const [
        report,
        sessions,
        nutritionLogs,
        foodEntries,
        habitLogs,
        habitAssignments,
        progressEntries,
        checkIn,
        habitStreaks,
      ] = await Promise.all([
        prisma.weeklyReport.findUnique({
          where: { clientId_weekStart: { clientId: targetUserId, weekStart } },
        }),
        prisma.workoutSession.findMany({
          where: { userId: targetUserId, date: { gte: weekStart, lt: weekEnd } },
          orderBy: { date: 'asc' },
        }),
        prisma.dailyNutritionLog.findMany({
          where: { userId: targetUserId, date: { gte: weekStart, lt: weekEnd } },
          orderBy: { date: 'asc' },
        }),
        prisma.foodEntry.findMany({
          where: { userId: targetUserId, date: { gte: weekStart, lt: weekEnd } },
        }),
        prisma.habitLog.findMany({
          where: { userId: targetUserId, date: { gte: weekStart, lt: weekEnd }, isComplete: true },
        }),
        prisma.habitAssignment.count({
          where: { clientId: targetUserId, isActive: true },
        }),
        prisma.progress.findMany({
          where: { userId: targetUserId, date: { gte: weekStart, lt: weekEnd } },
          orderBy: { date: 'asc' },
        }),
        prisma.checkIn.findUnique({
          where: { clientId_weekStart: { clientId: targetUserId, weekStart } },
        }),
        prisma.habitStreak.findMany({
          where: { userId: targetUserId },
          select: { longestStreak: true },
        }),
      ]);

      // ─── Section 1: Workout Compliance ─────────
      const workoutsCompleted = sessions.length;
      const workoutsAssigned = report?.workoutsAssigned ?? 0;
      const complianceRate = workoutsAssigned > 0
        ? Math.round((workoutsCompleted / workoutsAssigned) * 100)
        : 0;

      // ─── Section 2: Nutrition Overview ─────────
      const daysWithLogs = nutritionLogs.length;
      const totalCalories = foodEntries.reduce((sum, e) => sum + (e.calories ?? 0), 0);
      const avgDailyCalories = daysWithLogs > 0 ? Math.round(totalCalories / daysWithLogs) : 0;
      const totalProtein = foodEntries.reduce((sum, e) => {
        const m = (e.macros ?? {}) as Record<string, number>;
        return sum + (m.proteinG ?? 0);
      }, 0);
      const totalCarbs = foodEntries.reduce((sum, e) => {
        const m = (e.macros ?? {}) as Record<string, number>;
        return sum + (m.carbsG ?? 0);
      }, 0);
      const totalFat = foodEntries.reduce((sum, e) => {
        const m = (e.macros ?? {}) as Record<string, number>;
        return sum + (m.fatG ?? 0);
      }, 0);
      const avgProtein = daysWithLogs > 0 ? Math.round(totalProtein / daysWithLogs) : 0;
      const avgCarbs = daysWithLogs > 0 ? Math.round(totalCarbs / daysWithLogs) : 0;
      const avgFat = daysWithLogs > 0 ? Math.round(totalFat / daysWithLogs) : 0;
      const nutritionCompliance = report?.nutritionScore ?? Math.min(100, Math.round((daysWithLogs / 7) * 100));

      // ─── Section 3: Habits ─────────────────────
      const habitsCompleted = habitLogs.length;
      const bestStreak = Math.max(0, ...habitStreaks.map((s) => s.longestStreak));
      const habitsAssigned = habitAssignments;

      // ─── Section 4: Progress ───────────────────
      const weights = progressEntries.filter((e) => e.weight !== null);
      let weightTrend = 'No data';
      let thisWeekWeight = '';
      let prevWeekWeight = '';
      if (weights.length >= 2) {
        const diff = weights[weights.length - 1].weight! - weights[0].weight!;
        if (Math.abs(diff) < 0.2) weightTrend = 'Stable';
        else if (diff > 0) weightTrend = `Up ${diff.toFixed(1)} kg`;
        else weightTrend = `Down ${Math.abs(diff).toFixed(1)} kg`;
        thisWeekWeight = `${weights[weights.length - 1].weight} kg`;
        prevWeekWeight = `${weights[0].weight} kg`;
      } else if (weights.length === 1) {
        weightTrend = 'Stable (1 entry)';
        thisWeekWeight = `${weights[0].weight} kg`;
      }

      // ─── Build PDF document ───────────────────
      const weekLabel = `${weekStart.toISOString().slice(0, 10)} to ${new Date(weekEnd.getTime() - 86400000).toISOString().slice(0, 10)}`;
      const generatedDate = new Date().toISOString().slice(0, 10);

      const docDefinition = {
        pageSize: 'A4',
        pageMargins: [40, 60, 40, 60],

        header: (currentPage: number, _pageCount: number) =>
          currentPage === 1
            ? {
                margin: [40, 20, 40, 0],
                columns: [
                  {
                    text: appName,
                    fontSize: 18,
                    bold: true,
                    color: primaryColor,
                    alignment: 'left',
                  },
                  {
                    text: 'Weekly Report',
                    fontSize: 18,
                    bold: true,
                    color: primaryColor,
                    alignment: 'right',
                  },
                ],
              }
            : { text: '' },

        footer: (currentPage: number, pageCount: number) => ({
          margin: [40, 0, 40, 20],
          columns: [
            {
              text: `Generated by ${appName} on ${generatedDate}`,
              fontSize: 8,
              color: '#999999',
              alignment: 'left',
            },
            {
              text: `${currentPage} / ${pageCount}`,
              fontSize: 8,
              color: '#999999',
              alignment: 'right',
            },
          ],
        }),

        content: [
          // Title with dark header bar
          {
            canvas: [
              {
                type: 'rect',
                x: 0,
                y: 0,
                w: 515,
                h: 60,
                color: primaryColor,
              },
            ],
          },
          {
            text: '',
            margin: [0, 10, 0, 0],
          },
          {
            columns: [
              {
                width: '50%',
                stack: [
                  { text: 'Coach', fontSize: 9, color: '#888888', bold: true },
                  { text: coachName, fontSize: 13, margin: [0, 2, 0, 0] },
                ],
              },
              {
                width: '50%',
                stack: [
                  { text: 'Client', fontSize: 9, color: '#888888', bold: true },
                  { text: clientName, fontSize: 13, margin: [0, 2, 0, 0] },
                ],
              },
            ],
            margin: [0, 15, 0, 15],
          },
          {
            text: `Week of ${weekLabel}`,
            fontSize: 10,
            color: '#666666',
            margin: [0, 0, 0, 20],
          },

          // Section 1: Workout Compliance
          sectionHeader('Workout Compliance', primaryColor),
          {
            layout: 'noBorders',
            table: {
              widths: ['*', '*', '*'],
              body: [
                [
                  metricCell('Compliance Rate', `${complianceRate}%`, primaryColor),
                  metricCell('Completed', String(workoutsCompleted), primaryColor),
                  metricCell('Assigned', String(workoutsAssigned), primaryColor),
                ],
              ],
            },
            margin: [0, 5, 0, 15],
          },

          // Section 2: Nutrition Overview
          sectionHeader('Nutrition Overview', primaryColor),
          {
            layout: 'noBorders',
            table: {
              widths: ['*', '*', '*', '*'],
              body: [
                [
                  metricCell('Avg Daily Cal', String(avgDailyCalories), primaryColor),
                  metricCell('Avg Protein', `${avgProtein}g`, primaryColor),
                  metricCell('Avg Carbs', `${avgCarbs}g`, primaryColor),
                  metricCell('Avg Fat', `${avgFat}g`, primaryColor),
                ],
              ],
            },
            margin: [0, 5, 0, 5],
          },
          {
            text: `Nutrition Compliance Score: ${nutritionCompliance}/100`,
            fontSize: 10,
            color: '#444444',
            margin: [0, 0, 0, 15],
          },

          // Section 3: Habits
          sectionHeader('Habits', primaryColor),
          {
            layout: 'noBorders',
            table: {
              widths: ['*', '*', '*'],
              body: [
                [
                  metricCell('Completed', String(habitsCompleted), primaryColor),
                  metricCell('Assigned', String(habitsAssigned), primaryColor),
                  metricCell('Best Streak', String(bestStreak), primaryColor),
                ],
              ],
            },
            margin: [0, 5, 0, 15],
          },

          // Section 4: Progress
          sectionHeader('Progress', primaryColor),
          {
            layout: 'noBorders',
            table: {
              widths: ['*', '*', '*'],
              body: [
                [
                  metricCell('Weight Trend', weightTrend, primaryColor),
                  metricCell('This Week', thisWeekWeight || 'N/A', primaryColor),
                  metricCell('Previous', prevWeekWeight || 'N/A', primaryColor),
                ],
              ],
            },
            margin: [0, 5, 0, 15],
          },

          // Section 5: Check-in Summary
          ...((checkIn
            ? [
                sectionHeader('Check-in Summary', primaryColor),
                checkIn.overallFeeling != null
                  ? {
                      text: `Overall Feeling: ${checkIn.overallFeeling}/10`,
                      fontSize: 10,
                      margin: [0, 5, 0, 3],
                    }
                  : { text: '' },
                checkIn.wins
                  ? {
                      columns: [
                        { text: 'Wins:', fontSize: 10, bold: true, width: 50 },
                        { text: checkIn.wins, fontSize: 10 },
                      ],
                      margin: [0, 3, 0, 3],
                    }
                  : { text: '' },
                checkIn.struggles
                  ? {
                      columns: [
                        { text: 'Struggles:', fontSize: 10, bold: true, width: 65 },
                        { text: checkIn.struggles, fontSize: 10 },
                      ],
                      margin: [0, 3, 0, 3],
                    }
                  : { text: '' },
                checkIn.adherenceNotes
                  ? {
                      columns: [
                        { text: 'Adherence:', fontSize: 10, bold: true, width: 75 },
                        { text: checkIn.adherenceNotes, fontSize: 10 },
                      ],
                      margin: [0, 3, 0, 15],
                    }
                  : { text: '', margin: [0, 0, 0, 15] },
              ]
            : [
                sectionHeader('Check-in Summary', primaryColor),
                { text: 'No check-in submitted this week.', fontSize: 10, color: '#888888', margin: [0, 5, 0, 15] },
              ]) as any),

          // Section 6: Coach Notes
          ...((report?.coachFeedback
            ? [
                sectionHeader('Coach Notes', primaryColor),
                { text: report.coachFeedback, fontSize: 10, margin: [0, 5, 0, 15] },
              ]
            : [
                sectionHeader('Coach Notes', primaryColor),
                { text: 'No coach notes for this week.', fontSize: 10, color: '#888888', margin: [0, 5, 0, 15] },
              ]) as any),
        ],

        defaultStyle: {
          font: 'Helvetica',
        },
      };

      const fonts = {
        Helvetica: {
          normal: 'Helvetica',
          bold: 'Helvetica-Bold',
          italics: 'Helvetica-Oblique',
          bolditalics: 'Helvetica-BoldOblique',
        },
      };

      const printer = new PdfPrinter(fonts);
      const pdfDoc = printer.createPdfKitDocument(docDefinition);

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="weekly-report-${weekStart.toISOString().slice(0, 10)}.pdf"`,
      );

      pdfDoc.pipe(res);
      pdfDoc.end();
    } catch (error) {
      next(error);
    }
  },
);

// ─── PDF helper builders ──────────────────────────

function sectionHeader(title: string, color: string) {
  return {
    text: title,
    fontSize: 13,
    bold: true,
    color: color,
    margin: [0, 10, 0, 5],
    decoration: 'underline' as const,
    decorationColor: color,
  };
}

function metricCell(label: string, value: string, color: string) {
  return {
    stack: [
      { text: value, fontSize: 16, bold: true, color: color, alignment: 'center' as const },
      { text: label, fontSize: 8, color: '#888888', alignment: 'center' as const, margin: [0, 2, 0, 0] },
    ],
  };
}

export default router;
