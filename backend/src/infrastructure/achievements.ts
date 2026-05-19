/**
 * Achievements / Badges Engine.
 * Evaluates badge criteria for a given user and returns earned status.
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export interface BadgeDefinition {
  id: string;
  emoji: string;
  name: string;
  description: string;
  earned: boolean;
  progress?: { current: number; target: number; label: string };
}

const BADGE_DEFINITIONS: Omit<BadgeDefinition, 'earned' | 'progress'>[] = [
  { id: 'first_workout', emoji: '🥇', name: 'First Workout', description: 'Log 1 workout' },
  { id: '7day_streak', emoji: '🔥', name: '7-Day Streak', description: 'Workout 7 days in a row' },
  { id: 'workout_warrior', emoji: '💪', name: 'Workout Warrior', description: '30 total workouts' },
  { id: 'heavy_lifter', emoji: '🏋️', name: 'Heavy Lifter', description: 'Log 100 total sets' },
  { id: 'meal_tracker', emoji: '🥗', name: 'Meal Tracker', description: 'Log 10 meals' },
  { id: 'hydration_hero', emoji: '💧', name: 'Hydration Hero', description: 'Hit water goal 7 days in a row' },
  { id: 'step_master', emoji: '👣', name: 'Step Master', description: '10,000 steps for 14 days straight' },
  { id: 'goal_crusher', emoji: '🎯', name: 'Goal Crusher', description: '90%+ compliance for 4 weeks' },
  { id: 'progress_pic', emoji: '📸', name: 'Progress Pic', description: 'Upload first progress photo' },
  { id: 'measurement_milestone', emoji: '📏', name: 'Measurement Milestone', description: 'Log measurements 5 times' },
  { id: 'mindfulness_master', emoji: '🧘', name: 'Mindfulness Master', description: 'Complete mindfulness habit for 21 days' },
  { id: 'challenge_champion', emoji: '🏆', name: 'Challenge Champion', description: 'Win a challenge (top 3)' },
  { id: 'community_connector', emoji: '🤝', name: 'Community Connector', description: 'Join a group + post' },
  { id: 'perfect_week', emoji: '⭐', name: 'Perfect Week', description: '100% compliance for 7 days' },
  { id: 'consistency_king', emoji: '🔄', name: 'Consistency King', description: 'Log workouts every week for 12 weeks' },
];

/**
 * Evaluate all badge criteria for a user.
 * Returns each badge with earned status and progress info.
 */
export async function computeBadges(userId: string): Promise<BadgeDefinition[]> {
  const results: BadgeDefinition[] = [];

  // ── Pre-fetch commonly needed data ──
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [totalSessions, totalFoodEntries, totalGroupMemberships, totalGroupPosts] = await Promise.all([
    prisma.workoutSession.count({ where: { userId } }),
    prisma.foodEntry.count({ where: { userId } }),
    prisma.groupMember.count({ where: { userId } }),
    prisma.groupPost.count({ where: { authorId: userId } }),
  ]);

  // Count total sets from all workout sessions
  const sessions = await prisma.workoutSession.findMany({
    where: { userId },
    select: { completedExercises: true },
  });
  const totalSets = sessions.reduce((sum, s) => {
    const exercises = s.completedExercises as any[];
    return sum + (exercises || []).reduce((exSum: number, ex: any) => exSum + ((ex.setsCompleted || []).length), 0);
  }, 0);

  // Progress photos
  const progressWithPhotos = await prisma.progress.count({
    where: { userId, photos: { isEmpty: false } },
  });

  // Measurements count (JSON field: fetch and count in JS)
  const allProgress = await prisma.progress.findMany({
    where: { userId },
    select: { measurements: true },
  });
  const measurementsCount = allProgress.filter(p => p.measurements !== null).length;

  // Challenge top-3 placements
  const challengeParticipations = await prisma.challengeParticipant.findMany({
    where: { userId },
    select: { rank: true, challengeId: true },
  });
  const hasWonChallenge = challengeParticipations.some(p => p.rank && p.rank <= 3);

  // ── Evaluate each badge ──
  const evalMap: Record<string, () => Promise<{ earned: boolean; progress?: { current: number; target: number; label: string } }>> = {
    first_workout: async () => ({
      earned: totalSessions >= 1,
      progress: { current: Math.min(totalSessions, 1), target: 1, label: 'workouts' },
    }),

    '7day_streak': async () => {
      // Check for 7 consecutive days of workout sessions
      const sessions = await prisma.workoutSession.findMany({
        where: { userId },
        select: { date: true },
        orderBy: { date: 'desc' },
        take: 7,
      });
      if (sessions.length < 7) {
        return { earned: false, progress: { current: sessions.length, target: 7, label: 'consecutive days' } };
      }
      // Check if they're consecutive
      const dates = sessions.map(s => {
        const d = new Date(s.date);
        d.setHours(0, 0, 0, 0);
        return d.getTime();
      });
      let consecutive = 1;
      for (let i = 1; i < dates.length; i++) {
        const diffDays = (dates[i - 1] - dates[i]) / (1000 * 60 * 60 * 24);
        if (diffDays === 1) {
          consecutive++;
        } else {
          break;
        }
      }
      return {
        earned: consecutive >= 7,
        progress: { current: consecutive, target: 7, label: 'day streak' },
      };
    },

    workout_warrior: async () => ({
      earned: totalSessions >= 30,
      progress: { current: Math.min(totalSessions, 30), target: 30, label: 'workouts' },
    }),

    heavy_lifter: async () => ({
      earned: totalSets >= 100,
      progress: { current: Math.min(totalSets, 100), target: 100, label: 'sets' },
    }),

    meal_tracker: async () => ({
      earned: totalFoodEntries >= 10,
      progress: { current: Math.min(totalFoodEntries, 10), target: 10, label: 'meals' },
    }),

    hydration_hero: async () => {
      // Check water habit for 7 consecutive days
      const waterHabit = await findHabitByCategory(userId, 'WATER');
      if (!waterHabit) return { earned: false };
      const streak = await getConsecutiveDays(userId, waterHabit, 7);
      return {
        earned: streak >= 7,
        progress: { current: streak, target: 7, label: 'consecutive days' },
      };
    },

    step_master: async () => {
      const stepsHabit = await findHabitByCategory(userId, 'STEPS');
      if (!stepsHabit) return { earned: false };
      const streak = await getConsecutiveDays(userId, stepsHabit, 14);
      return {
        earned: streak >= 14,
        progress: { current: streak, target: 14, label: 'consecutive days' },
      };
    },

    goal_crusher: async () => {
      // Check weekly reports for 90%+ compliance across 4 weeks
      const fourWeeksAgo = new Date(today);
      fourWeeksAgo.setDate(fourWeeksAgo.getDate() - 28);
      const reports = await prisma.weeklyReport.findMany({
        where: { clientId: userId, weekStart: { gte: fourWeeksAgo } },
        select: { complianceRate: true },
      });
      const highCompliance = reports.filter(r => (r.complianceRate || 0) >= 90);
      return {
        earned: highCompliance.length >= 4,
        progress: { current: highCompliance.length, target: 4, label: 'weeks at 90%+' },
      };
    },

    progress_pic: async () => ({
      earned: progressWithPhotos >= 1,
      progress: { current: Math.min(progressWithPhotos, 1), target: 1, label: 'photos' },
    }),

    measurement_milestone: async () => ({
      earned: measurementsCount >= 5,
      progress: { current: Math.min(measurementsCount, 5), target: 5, label: 'measurements logged' },
    }),

    mindfulness_master: async () => {
      const mindfulnessHabit = await findHabitByCategory(userId, 'MINDFULNESS');
      if (!mindfulnessHabit) return { earned: false };
      const streak = await getConsecutiveDays(userId, mindfulnessHabit, 21);
      return {
        earned: streak >= 21,
        progress: { current: streak, target: 21, label: 'consecutive days' },
      };
    },

    challenge_champion: async () => ({
      earned: hasWonChallenge,
    }),

    community_connector: async () => ({
      earned: totalGroupMemberships >= 1 && totalGroupPosts >= 1,
      progress: {
        current: totalGroupMemberships >= 1 && totalGroupPosts >= 1 ? 2 : (totalGroupMemberships >= 1 ? 1 : 0),
        target: 2,
        label: 'joined group + posted',
      },
    }),

    perfect_week: async () => {
      const sevenDaysAgo = new Date(today);
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      // Count distinct days with completed habit logs in past 7 days
      const distinctDays = new Set<string>();
      const recentLogs = await prisma.habitLog.findMany({
        where: { userId, date: { gte: sevenDaysAgo }, isComplete: true },
        select: { date: true },
      });
      for (const log of recentLogs) {
        distinctDays.add(log.date.toISOString().split('T')[0]);
      }
      return {
        earned: distinctDays.size >= 7,
        progress: { current: distinctDays.size, target: 7, label: 'days at 100%' },
      };
    },

    consistency_king: async () => {
      // Check if user has workout sessions each week for the past 12 weeks
      const twelveWeeksAgo = new Date(today);
      twelveWeeksAgo.setDate(twelveWeeksAgo.getDate() - 84);
      const sessions = await prisma.workoutSession.findMany({
        where: { userId, date: { gte: twelveWeeksAgo } },
        select: { date: true },
      });
      const weeksWithWorkout = new Set<string>();
      for (const s of sessions) {
        const d = new Date(s.date);
        const weekStart = new Date(d);
        weekStart.setDate(d.getDate() - d.getDay());
        weeksWithWorkout.add(weekStart.toISOString().split('T')[0]);
      }
      return {
        earned: weeksWithWorkout.size >= 12,
        progress: { current: weeksWithWorkout.size, target: 12, label: 'weeks with workouts' },
      };
    },
  };

  for (const def of BADGE_DEFINITIONS) {
    const evaluator = evalMap[def.id];
    if (evaluator) {
      const { earned, progress } = await evaluator();
      results.push({ ...def, earned, progress });
    } else {
      results.push({ ...def, earned: false });
    }
  }

  return results;
}

// ── Helpers ──

async function findHabitByCategory(userId: string, category: string): Promise<string | null> {
  const assignment = await prisma.habitAssignment.findFirst({
    where: { clientId: userId, isActive: true, habit: { category: category as any } },
    select: { habitId: true },
  });
  return assignment?.habitId || null;
}

async function getConsecutiveDays(userId: string, habitId: string, maxDays: number): Promise<number> {
  const logs = await prisma.habitLog.findMany({
    where: { userId, assignment: { habitId } },
    select: { date: true },
    orderBy: { date: 'desc' },
    take: maxDays,
  });

  if (logs.length === 0) return 0;

  let consecutive = 1;
  for (let i = 1; i < logs.length; i++) {
    const prev = new Date(logs[i - 1].date);
    const curr = new Date(logs[i].date);
    prev.setHours(0, 0, 0, 0);
    curr.setHours(0, 0, 0, 0);
    const diffDays = (prev.getTime() - curr.getTime()) / (1000 * 60 * 60 * 24);
    if (diffDays === 1) {
      consecutive++;
    } else {
      break;
    }
  }

  return consecutive;
}
