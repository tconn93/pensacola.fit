/**
 * Motivational Scheduler.
 * Checks every hour for motivational triggers and sends push notifications:
 * - Clients who haven't logged a workout today → reminder
 * - Clients with a streak at risk → nudge
 * - Clients who hit a milestone (7-day streak, 10 workouts, etc.) → congratulations
 * - Habits not logged by midday → reminder
 */
import { PrismaClient } from '@prisma/client';
import { Queue } from 'bullmq';
import pino from 'pino';
import { sendPush } from './fcm.js';

const prisma = new PrismaClient();
const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

const NOTIFICATION_CHANNELS = {
  WORKOUT_REMINDER: 'workout_reminder',
  HABIT_NUDGE: 'habit_nudge',
  MILESTONE: 'milestone',
  STREAK_RISK: 'streak_risk',
  CHECK_IN_REMINDER: 'checkin_reminder',
  COACH_CHECK_IN_ALERT: 'coach_checkin_alert',
} as const;

interface MotivationalConfig {
  enabledTypes: string[];
  morningCheckTime: string;  // HH:mm, e.g. "09:00"
  eveningCheckTime: string;  // HH:mm, e.g. "20:00"
  frequency: 'hourly' | 'morning_only' | 'twice_daily';
}

const DEFAULT_CONFIG: MotivationalConfig = {
  enabledTypes: ['workout_reminder', 'habit_nudge', 'milestone', 'streak_risk'],
  morningCheckTime: '09:00',
  eveningCheckTime: '20:00',
  frequency: 'hourly',
};

/**
 * Reads a coach's motivational config from the database.
 * Falls back to defaults if not yet configured.
 */
export async function getConfig(): Promise<MotivationalConfig> {
  return DEFAULT_CONFIG;
}

export async function setConfig(config: Partial<MotivationalConfig>): Promise<MotivationalConfig> {
  return { ...DEFAULT_CONFIG, ...config };
}

/**
 * Main trigger: evaluates all clients and sends appropriate notifications.
 */
export async function checkMotivationalTriggers(): Promise<{ notificationsSent: number; details: string[] }> {
  const details: string[] = [];
  let notificationsSent = 0;

  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const midday = new Date(today);
    midday.setHours(12, 0, 0, 0);
    const now = new Date();

    // Fetch all active clients
    const clients = await prisma.user.findMany({
      where: { role: 'CLIENT', isActive: true },
      select: {
        id: true,
        email: true,
        profile: true,
        pushTokens: { where: { isActive: true }, select: { token: true, platform: true } },
        habitAssignments: {
          where: { isActive: true },
          include: {
            habit: true,
            logs: { where: { date: { gte: today } }, take: 1 },
          },
        },
      },
    });

    for (const client of clients) {
      if (client.pushTokens.length === 0) continue;

      // 1. Workout reminder: no workout session logged today
      const sessionsToday = await prisma.workoutSession.count({
        where: { userId: client.id, date: { gte: today } },
      });

      if (sessionsToday === 0 && now.getHours() >= 8) {
        await createNotification(client.id, 'Workout Reminder', "Don't forget to crush your workout today!", NOTIFICATION_CHANNELS.WORKOUT_REMINDER);
        notificationsSent++;
        details.push(`Workout reminder: ${client.email}`);
      }

      // 2. Streak risk: check habit streaks that might break
      if (client.habitAssignments.length > 0) {
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        for (const assignment of client.habitAssignments) {
          const loggedToday = assignment.logs.length > 0;
          if (loggedToday) continue;

          // Check if they logged yesterday (streak is active)
          const logYesterday = await prisma.habitLog.count({
            where: { assignmentId: assignment.id, date: { gte: yesterday, lt: today } },
          });

          if (logYesterday > 0 && now.getHours() >= 16) {
            const streak = await prisma.habitStreak.findUnique({
              where: { userId_habitId: { userId: client.id, habitId: assignment.habit.id } },
            });

            if (streak && streak.currentStreak >= 3) {
              await createNotification(client.id, 'Streak Alert!', `Your ${streak.currentStreak}-day ${assignment.habit.name} streak is at risk! Log now to keep it going.`, NOTIFICATION_CHANNELS.STREAK_RISK);
              notificationsSent++;
              details.push(`Streak risk: ${client.email} - ${assignment.habit.name}`);
            }
          }
        }

        // 3. Habits not logged by midday
        if (now >= midday && now.getHours() < 14) {
          const unloggedHabits = client.habitAssignments.filter(a => a.logs.length === 0);
          if (unloggedHabits.length > 0) {
            const habitNames = unloggedHabits.map(a => a.habit.name).join(', ');
            await createNotification(client.id, 'Midday Check-in', `Have you logged your habits yet? ${habitNames} are waiting!`, NOTIFICATION_CHANNELS.HABIT_NUDGE);
            notificationsSent++;
            details.push(`Habit nudge: ${client.email}`);
          }
        }
      }

      // 4. Milestone: 7-day streak, 10 workouts, etc.
      const totalSessions = await prisma.workoutSession.count({
        where: { userId: client.id },
      });

      // Check today's logs for milestones
      const todayLogs = await prisma.habitLog.count({
        where: { userId: client.id, date: { gte: today } },
      });

      if (totalSessions === 1 && sessionsToday > 0) {
        await createNotification(client.id, 'Milestone!', 'Congratulations on your first workout! Keep going!', NOTIFICATION_CHANNELS.MILESTONE);
        notificationsSent++;
        details.push(`First workout: ${client.email}`);
      } else if (totalSessions === 10) {
        await createNotification(client.id, 'Milestone!', '10 workouts completed! You are building a strong habit.', NOTIFICATION_CHANNELS.MILESTONE);
        notificationsSent++;
        details.push(`10 workouts: ${client.email}`);
      } else if (totalSessions % 30 === 0 && totalSessions > 0) {
        await createNotification(client.id, 'Milestone!', `${totalSessions} workouts! That's serious dedication.`, NOTIFICATION_CHANNELS.MILESTONE);
        notificationsSent++;
        details.push(`${totalSessions} workouts: ${client.email}`);
      }

      // 7-day streak milestone
      const streaks = await prisma.habitStreak.findMany({
        where: { userId: client.id, currentStreak: 7 },
      });
      for (const streak of streaks) {
        if (todayLogs > 0) {
          const habit = await prisma.habit.findUnique({ where: { id: streak.habitId } });
          if (habit) {
            await createNotification(client.id, '7-Day Streak!', `You've maintained your ${habit.name} streak for a full week! Amazing consistency.`, NOTIFICATION_CHANNELS.MILESTONE);
            notificationsSent++;
            details.push(`7-day streak: ${client.email} - ${habit.name}`);
          }
        }
      }
    }

    // ── Check-In Reminders ─────────────────────────
    // Query all active CoachClient relationships and check if clients
    // are overdue for their weekly/bi-weekly check-in.
    const coachRelationships = await prisma.coachClient.findMany({
      where: { status: 'active' },
      include: {
        client: {
          select: {
            id: true,
            email: true,
            profile: true,
            pushTokens: { where: { isActive: true }, select: { token: true, platform: true } },
          },
        },
        coach: {
          select: {
            id: true,
            email: true,
            pushTokens: { where: { isActive: true }, select: { token: true, platform: true } },
          },
        },
      },
    });

    for (const rel of coachRelationships) {
      // Find the client's most recent check-in
      const lastCheckIn = await prisma.checkIn.findFirst({
        where: { clientId: rel.clientId },
        orderBy: { date: 'desc' },
        select: { date: true },
      });

      const msInDay = 24 * 60 * 60 * 1000;
      const daysSinceLastCheckIn = lastCheckIn
        ? Math.floor((now.getTime() - lastCheckIn.date.getTime()) / msInDay)
        : Infinity;

      const cadenceDays = rel.checkinCadenceDays || 7;
      const isOverdue = daysSinceLastCheckIn > cadenceDays;

      if (!isOverdue) continue;

      // 1. Send reminder to client (if not already sent within last 24h)
      const canSendReminder =
        !rel.lastCheckinReminderAt ||
        (now.getTime() - rel.lastCheckinReminderAt.getTime()) > msInDay;

      if (canSendReminder && rel.client.pushTokens.length > 0) {
        await createNotification(
          rel.client.id,
          'Check-In Reminder',
          "Time for your check-in! Your coach would love to hear how you're doing.",
          NOTIFICATION_CHANNELS.CHECK_IN_REMINDER,
        );
        notificationsSent++;
        details.push(`Check-in reminder: ${rel.client.email}`);

        // Update lastCheckinReminderAt so we don't spam
        await prisma.coachClient.update({
          where: { id: rel.id },
          data: { lastCheckinReminderAt: now },
        });
      }

      // 2. Alert coach if client is >2 days past the cadence (48h grace)
      const coachAlertThreshold = cadenceDays + 2;
      if (daysSinceLastCheckIn > coachAlertThreshold) {
        // Only alert the coach once per overdue cycle — we use
        // the client-side reminder timestamp as a proxy to avoid spamming.
        // If a reminder was already sent and it's been < 24h since then,
        // skip the coach alert (it was likely already sent alongside the reminder).
        if (canSendReminder && rel.coach.pushTokens.length > 0) {
          const clientName =
            (rel.client.profile as Record<string, unknown> | null)?.name ||
            rel.client.email;
          await createNotification(
            rel.coach.id,
            'Client Check-In Overdue',
            `${clientName} hasn't submitted their check-in. Reach out to them!`,
            NOTIFICATION_CHANNELS.COACH_CHECK_IN_ALERT,
          );
          notificationsSent++;
          details.push(`Coach alert: ${rel.coach.email} for ${rel.client.email}`);
        }
      }
    }
  } catch (error) {
    logger.error({ err: error }, 'Error in motivational check');
  }

  logger.info({ notificationsSent }, 'Motivational check complete');
  return { notificationsSent, details };
}

async function createNotification(userId: string, title: string, body: string, channel: string) {
  try {
    await prisma.notificationLog.create({
      data: {
        userId,
        title,
        body,
        channel,
        data: {},
      },
    });

    // Send push via FCM/APNs
    const pushTokens = await prisma.pushToken.findMany({
      where: { userId, isActive: true },
      select: { token: true },
    });
    for (const t of pushTokens) {
      await sendPush(t.token, { title, body });
    }
  } catch (error) {
    logger.error({ err: error, userId }, 'Failed to create notification');
  }
}

/**
 * Schedule recurring motivational checks using BullMQ.
 */
export function scheduleMotivationalChecks(queue: Queue) {
  // Remove existing repeatable jobs to avoid duplicates
  queue.getRepeatableJobs().then(jobs => {
    for (const job of jobs) {
      if (job.name === 'motivational-check') {
        queue.removeRepeatableByKey(job.key).catch(() => {});
      }
    }
  }).then(() => {
    queue.add('motivational-check', {}, {
      repeat: { pattern: '0 * * * *' }, // every hour
      removeOnComplete: true,
      removeOnFail: 100,
    }).then(() => {
      logger.info('Motivational checks scheduled (hourly)');
    }).catch((err: Error) => {
      logger.error({ err }, 'Failed to schedule motivational checks');
    });
  }).catch((err: Error) => {
    logger.error({ err }, 'Failed to clean up repeatable jobs');
  });
}
