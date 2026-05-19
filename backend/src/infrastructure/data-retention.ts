/**
 * Data Retention Policy Engine (GDPR Article 5(1)(e) / HIPAA compliance).
 *
 * Defines how long each data type is retained and runs periodic cleanup.
 * Registered as a BullMQ repeatable job (weekly, Sunday at 3am).
 */

import { PrismaClient } from '@prisma/client';
import type { Prisma } from '@prisma/client';
import pino from 'pino';

const logger = pino({ level: process.env.LOG_LEVEL || 'info', name: 'data-retention' });

// ─── Retention Policies ────────────────────────

interface RetentionPolicy {
  /** Keep data indefinitely (while account is active). */
  keepIndefinitely?: boolean;
  /** Delete records older than this many days. */
  maxAgeDays?: number;
  /** Optional Prisma WHERE condition (e.g., isActive === false). */
  condition?: Record<string, unknown>;
  /** Field to check age against. Defaults to 'createdAt'. */
  ageField?: string;
}

const RETENTION_POLICIES: Record<string, RetentionPolicy> = {
  Progress: { keepIndefinitely: true },            // health data — keep while account active
  WorkoutSession: { keepIndefinitely: true },      // fitness data — keep while account active
  FoodEntry: { maxAgeDays: 730 },                  // 2 years
  DailyNutritionLog: { maxAgeDays: 730 },           // 2 years
  NotificationLog: { maxAgeDays: 90 },              // 90 days
  CheckIn: { keepIndefinitely: true },              // coaching data — keep while active
  AuditLog: { maxAgeDays: 365 * 3 },                // 3 years (compliance minimum)
  PushToken: { maxAgeDays: 30, condition: { isActive: false } }, // 30 days after deactivation
  Invitation: { maxAgeDays: 365 },                  // 1 year
  ConsentRecord: { keepIndefinitely: true },         // legal records — keep forever
  WeeklyReport: { keepIndefinitely: true },          // coaching history
  AssessmentResponse: { keepIndefinitely: true },    // assessment history
  GroceryList: { maxAgeDays: 365 },                  // 1 year
  MealPrepTask: { maxAgeDays: 90 },                  // 90 days
  FastingSession: { maxAgeDays: 365 },               // 1 year
  GroupPost: { maxAgeDays: 365 * 2 },                // 2 years
  Reaction: { maxAgeDays: 365 },                     // 1 year
  ChallengeEntry: { maxAgeDays: 365 * 2 },           // 2 years
  HabitLog: { maxAgeDays: 365 * 2 },                 // 2 years
  Integration: { maxAgeDays: 30, condition: { isActive: false } }, // 30 days after disconnect
  Message: { maxAgeDays: 365 * 2 },                  // 2 years
  EventBooking: { maxAgeDays: 365 },                 // 1 year
};

export interface CleanupResult {
  purgedCounts: Record<string, number>;
  errors: string[];
  durationMs: number;
}

/**
 * Runs the retention cleanup — deletes records past their retention period
 * and logs the results to AuditLog.
 */
export async function runRetentionCleanup(
  prisma: PrismaClient | Prisma.TransactionClient,
): Promise<CleanupResult> {
  const startTime = Date.now();
  const purgedCounts: Record<string, number> = {};
  const errors: string[] = [];

  for (const [modelName, policy] of Object.entries(RETENTION_POLICIES)) {
    if (policy.keepIndefinitely) {
      continue; // skip models kept forever
    }

    if (!policy.maxAgeDays) {
      continue;
    }

    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - policy.maxAgeDays);

      const ageField = policy.ageField || 'createdAt';
      const whereClause: any = {
        [ageField]: { lt: cutoffDate },
      };

      // Merge any additional conditions
      if (policy.condition) {
        Object.assign(whereClause, policy.condition);
      }

      // Use type-safe dynamic model access via Prisma
      const modelDelegate = (prisma as any)[modelName.charAt(0).toLowerCase() + modelName.slice(1)];
      if (!modelDelegate || typeof modelDelegate.deleteMany !== 'function') {
        logger.warn({ modelName }, 'No Prisma delegate found for model');
        continue;
      }

      const result = await modelDelegate.deleteMany({ where: whereClause });
      const count = result.count;

      if (count > 0) {
        purgedCounts[modelName] = count;
        logger.info({ modelName, count, cutoffDate }, 'Retention cleanup purged records');
      }
    } catch (err: any) {
      errors.push(`${modelName}: ${err.message}`);
      logger.error({ err, modelName }, 'Retention cleanup failed for model');
    }
  }

  const durationMs = Date.now() - startTime;

  // Log retention run to AuditLog
  try {
    const auditDelegate = (prisma as any).auditLog;
    if (auditDelegate) {
      await auditDelegate.create({
        data: {
          userId: 'system',
          action: 'RETENTION_CLEANUP',
          resource: 'System',
          resourceId: 'retention-scheduler',
          ipAddress: 'system',
          metadata: { purgedCounts, durationMs, errors: errors.length > 0 ? errors : undefined },
        },
      });
    }
  } catch (err: any) {
    logger.error({ err }, 'Failed to write retention cleanup audit log');
  }

  const totalPurged = Object.values(purgedCounts).reduce((sum, c) => sum + c, 0);
  logger.info({ totalPurged, purgedCounts, durationMs }, 'Retention cleanup completed');

  return { purgedCounts, errors, durationMs };
}
