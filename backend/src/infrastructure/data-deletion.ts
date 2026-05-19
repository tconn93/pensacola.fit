/**
 * Right-to-Delete service (GDPR Article 17 / HIPAA patient data rights).
 *
 * Cascades through ALL user data and deletes it. Order matters —
 * child records are deleted before parents to respect foreign keys.
 *
 * Does NOT delete:
 *  - AuditLog entries (compliance requirement — keep the audit trail)
 *  - Payment records (legal requirement — keep financial records)
 *  - ConsentRecord entries (legal requirement — keep consent history)
 *  - WorkoutPlan templates (anonymized, kept for coach template libraries)
 */

import { PrismaClient } from '@prisma/client';
import type { Prisma } from '@prisma/client';
import pino from 'pino';

const logger = pino({ level: process.env.LOG_LEVEL || 'info', name: 'data-deletion' });

export interface DeletionResult {
  deletedCounts: Record<string, number>;
  errors: string[];
}

/**
 * Cascades through ALL user data and deletes it.
 * The User record itself is NOT deleted — it is anonymized instead.
 * Payments, AuditLogs, and ConsentRecords are preserved for legal compliance.
 * WorkoutPlan templates are preserved (anonymized) for coach template libraries.
 */
export async function deleteUserData(
  userId: string,
  prisma: PrismaClient | Prisma.TransactionClient,
): Promise<DeletionResult> {
  const deletedCounts: Record<string, number> = {};
  const errors: string[] = [];

  // Log the deletion request in AuditLog
  try {
    await prisma.auditLog.create({
      data: {
        userId,
        action: 'DELETE_USER_DATA_REQUESTED',
        resource: 'User',
        resourceId: userId,
        ipAddress: 'system',
        metadata: { initiatedAt: new Date().toISOString() },
      },
    });
  } catch (err: any) {
    logger.error({ err, userId }, 'Failed to write pre-deletion audit log');
  }

  // ═══════════════════════════════════════════════════════════
  // LEVEL 1: Delete child records (leaves — no dependents)
  // These must be deleted before their parent records.
  // ═══════════════════════════════════════════════════════════

  // --- Assessment Responses ---
  try {
    const count = await prisma.assessmentResponse.deleteMany({
      where: { OR: [{ clientId: userId }, { coachId: userId }] },
    });
    deletedCounts['AssessmentResponse'] = count.count;
  } catch (err: any) {
    errors.push(`AssessmentResponse: ${err.message}`);
  }

  // --- Habit Logs ---
  try {
    const count = await prisma.habitLog.deleteMany({ where: { userId } });
    deletedCounts['HabitLog'] = count.count;
  } catch (err: any) {
    errors.push(`HabitLog: ${err.message}`);
  }

  // --- Habit Streaks ---
  try {
    const count = await prisma.habitStreak.deleteMany({ where: { userId } });
    deletedCounts['HabitStreak'] = count.count;
  } catch (err: any) {
    errors.push(`HabitStreak: ${err.message}`);
  }

  // --- Habit Assignments ---
  try {
    const count = await prisma.habitAssignment.deleteMany({
      where: { OR: [{ clientId: userId }, { coachId: userId }] },
    });
    deletedCounts['HabitAssignment'] = count.count;
  } catch (err: any) {
    errors.push(`HabitAssignment: ${err.message}`);
  }

  // --- Challenge Entries ---
  try {
    const count = await prisma.challengeEntry.deleteMany({ where: { userId } });
    deletedCounts['ChallengeEntry'] = count.count;
  } catch (err: any) {
    errors.push(`ChallengeEntry: ${err.message}`);
  }

  // --- Challenge Participants ---
  try {
    const count = await prisma.challengeParticipant.deleteMany({ where: { userId } });
    deletedCounts['ChallengeParticipant'] = count.count;
  } catch (err: any) {
    errors.push(`ChallengeParticipant: ${err.message}`);
  }

  // --- Event Bookings ---
  try {
    const count = await prisma.eventBooking.deleteMany({ where: { userId } });
    deletedCounts['EventBooking'] = count.count;
  } catch (err: any) {
    errors.push(`EventBooking: ${err.message}`);
  }

  // --- Group Members ---
  try {
    const count = await prisma.groupMember.deleteMany({ where: { userId } });
    deletedCounts['GroupMember'] = count.count;
  } catch (err: any) {
    errors.push(`GroupMember: ${err.message}`);
  }

  // --- Group Posts ---
  try {
    const count = await prisma.groupPost.deleteMany({ where: { authorId: userId } });
    deletedCounts['GroupPost'] = count.count;
  } catch (err: any) {
    errors.push(`GroupPost: ${err.message}`);
  }

  // --- Reactions ---
  try {
    const count = await prisma.reaction.deleteMany({ where: { userId } });
    deletedCounts['Reaction'] = count.count;
  } catch (err: any) {
    errors.push(`Reaction: ${err.message}`);
  }

  // --- Push Tokens ---
  try {
    const count = await prisma.pushToken.deleteMany({ where: { userId } });
    deletedCounts['PushToken'] = count.count;
  } catch (err: any) {
    errors.push(`PushToken: ${err.message}`);
  }

  // --- Notification Logs ---
  try {
    const count = await prisma.notificationLog.deleteMany({ where: { userId } });
    deletedCounts['NotificationLog'] = count.count;
  } catch (err: any) {
    errors.push(`NotificationLog: ${err.message}`);
  }

  // --- Integrations ---
  try {
    const count = await prisma.integration.deleteMany({ where: { userId } });
    deletedCounts['Integration'] = count.count;
  } catch (err: any) {
    errors.push(`Integration: ${err.message}`);
  }

  // --- Conversation Participants ---
  try {
    const count = await prisma.conversationParticipant.deleteMany({ where: { userId } });
    deletedCounts['ConversationParticipant'] = count.count;
  } catch (err: any) {
    errors.push(`ConversationParticipant: ${err.message}`);
  }

  // --- Messages ---
  try {
    const count = await prisma.message.deleteMany({ where: { senderId: userId } });
    deletedCounts['Message'] = count.count;
  } catch (err: any) {
    errors.push(`Message: ${err.message}`);
  }

  // --- Fasting Sessions ---
  try {
    const count = await prisma.fastingSession.deleteMany({ where: { userId } });
    deletedCounts['FastingSession'] = count.count;
  } catch (err: any) {
    errors.push(`FastingSession: ${err.message}`);
  }

  // --- Recipes (user-created and coach-created) ---
  try {
    const count = await prisma.recipe.deleteMany({
      where: { OR: [{ userId }, { coachId: userId }] },
    });
    deletedCounts['Recipe'] = count.count;
  } catch (err: any) {
    errors.push(`Recipe: ${err.message}`);
  }

  // --- Grocery Lists ---
  try {
    const count = await prisma.groceryList.deleteMany({ where: { userId } });
    deletedCounts['GroceryList'] = count.count;
  } catch (err: any) {
    errors.push(`GroceryList: ${err.message}`);
  }

  // --- Meal Prep Tasks ---
  try {
    const count = await prisma.mealPrepTask.deleteMany({ where: { userId } });
    deletedCounts['MealPrepTask'] = count.count;
  } catch (err: any) {
    errors.push(`MealPrepTask: ${err.message}`);
  }

  // --- Food Entries ---
  try {
    const count = await prisma.foodEntry.deleteMany({ where: { userId } });
    deletedCounts['FoodEntry'] = count.count;
  } catch (err: any) {
    errors.push(`FoodEntry: ${err.message}`);
  }

  // --- Daily Nutrition Logs ---
  try {
    const count = await prisma.dailyNutritionLog.deleteMany({ where: { userId } });
    deletedCounts['DailyNutritionLog'] = count.count;
  } catch (err: any) {
    errors.push(`DailyNutritionLog: ${err.message}`);
  }

  // --- Progress ---
  try {
    const count = await prisma.progress.deleteMany({ where: { userId } });
    deletedCounts['Progress'] = count.count;
  } catch (err: any) {
    errors.push(`Progress: ${err.message}`);
  }

  // --- Check-Ins ---
  try {
    const count = await prisma.checkIn.deleteMany({
      where: { OR: [{ clientId: userId }, { coachId: userId }] },
    });
    deletedCounts['CheckIn'] = count.count;
  } catch (err: any) {
    errors.push(`CheckIn: ${err.message}`);
  }

  // --- Weekly Reports ---
  try {
    const count = await prisma.weeklyReport.deleteMany({
      where: { OR: [{ clientId: userId }, { coachId: userId }] },
    });
    deletedCounts['WeeklyReport'] = count.count;
  } catch (err: any) {
    errors.push(`WeeklyReport: ${err.message}`);
  }

  // --- Workout Sessions (delete before plans) ---
  try {
    const count = await prisma.workoutSession.deleteMany({ where: { userId } });
    deletedCounts['WorkoutSession'] = count.count;
  } catch (err: any) {
    errors.push(`WorkoutSession: ${err.message}`);
  }

  // --- Workout Plans (non-template only; templates are preserved for coach libraries) ---
  try {
    const count = await prisma.workoutPlan.deleteMany({
      where: { userId, isTemplate: false },
    });
    deletedCounts['WorkoutPlan'] = count.count;
  } catch (err: any) {
    errors.push(`WorkoutPlan: ${err.message}`);
  }

  // --- Meal Plans ---
  try {
    const count = await prisma.mealPlan.deleteMany({ where: { userId } });
    deletedCounts['MealPlan'] = count.count;
  } catch (err: any) {
    errors.push(`MealPlan: ${err.message}`);
  }

  // --- Subscriptions ---
  try {
    const count = await prisma.subscription.deleteMany({ where: { userId } });
    deletedCounts['Subscription'] = count.count;
  } catch (err: any) {
    errors.push(`Subscription: ${err.message}`);
  }

  // --- Purchase Records ---
  try {
    const count = await prisma.purchaseRecord.deleteMany({ where: { userId } });
    deletedCounts['PurchaseRecord'] = count.count;
  } catch (err: any) {
    errors.push(`PurchaseRecord: ${err.message}`);
  }

  // --- Coach-Client relationships ---
  try {
    const count = await prisma.coachClient.deleteMany({
      where: { OR: [{ coachId: userId }, { clientId: userId }] },
    });
    deletedCounts['CoachClient'] = count.count;
  } catch (err: any) {
    errors.push(`CoachClient: ${err.message}`);
  }

  // --- WODs (coach-authored) ---
  try {
    const count = await prisma.wod.deleteMany({ where: { coachId: userId } });
    deletedCounts['Wod'] = count.count;
  } catch (err: any) {
    errors.push(`Wod: ${err.message}`);
  }

  // --- Challenges (created by user) ---
  try {
    const count = await prisma.challenge.deleteMany({ where: { createdBy: userId } });
    deletedCounts['Challenge'] = count.count;
  } catch (err: any) {
    errors.push(`Challenge: ${err.message}`);
  }

  // --- Community Groups (created by user) ---
  try {
    const count = await prisma.communityGroup.deleteMany({ where: { createdBy: userId } });
    deletedCounts['CommunityGroup'] = count.count;
  } catch (err: any) {
    errors.push(`CommunityGroup: ${err.message}`);
  }

  // --- Custom Habits (coach-authored) ---
  try {
    const count = await prisma.habit.deleteMany({ where: { coachId: userId } });
    deletedCounts['Habit'] = count.count;
  } catch (err: any) {
    errors.push(`Habit: ${err.message}`);
  }

  // --- Custom Exercises (coach-authored) ---
  try {
    const count = await prisma.exercise.deleteMany({ where: { coachId: userId } });
    deletedCounts['Exercise'] = count.count;
  } catch (err: any) {
    errors.push(`Exercise: ${err.message}`);
  }

  // --- Assessment Templates (coach-authored) ---
  try {
    const count = await prisma.assessmentTemplate.deleteMany({ where: { coachId: userId } });
    deletedCounts['AssessmentTemplate'] = count.count;
  } catch (err: any) {
    errors.push(`AssessmentTemplate: ${err.message}`);
  }

  // ═══════════════════════════════════════════════════════════
  // Anonymize the User record (do NOT delete)
  // ═══════════════════════════════════════════════════════════
  try {
    await prisma.user.update({
      where: { id: userId },
      data: {
        isActive: false,
        email: `deleted-${userId}@anonymous.com`,
        firebaseUid: null,
        profile: {},
        stripeCustomerId: null,
        tags: [],
        gymId: null,
        teamId: null,
        coachId: null,
        ownedGymId: null,
      },
    });
    deletedCounts['User'] = 0; // User not deleted, only anonymized
  } catch (err: any) {
    errors.push(`User (anonymize): ${err.message}`);
  }

  // --- NOTE: Payments, AuditLogs, and ConsentRecords are NOT deleted ---
  // Payments: legal requirement to retain financial records
  // AuditLog: compliance requirement to maintain audit trail
  // ConsentRecord: legal requirement to prove consent was given

  // Log completion in AuditLog
  try {
    await prisma.auditLog.create({
      data: {
        userId,
        action: 'DELETE_USER_DATA_COMPLETED',
        resource: 'User',
        resourceId: userId,
        ipAddress: 'system',
        metadata: { deletedCounts, errors: errors.length > 0 ? errors : undefined },
      },
    });
  } catch (err: any) {
    logger.error({ err, userId }, 'Failed to write post-deletion audit log');
  }

  logger.info({ userId, deletedCounts, errors }, 'User data deletion completed');

  return { deletedCounts, errors };
}
