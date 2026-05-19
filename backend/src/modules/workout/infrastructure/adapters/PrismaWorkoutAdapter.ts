/**
 * Prisma adapter for WorkoutRepositoryPort.
 * Maps domain WorkoutPlan ↔ Prisma Json fields.
 * Transparent caching (Redis TTL 7d, fetch-on-miss).
 * Explicit selects for perf.
 * 
 * SOLID: ISP (repo only), type-safe mapping.
 */
import { PrismaClient } from '@prisma/client';
import type { Prisma } from '@prisma/client';
import type { WorkoutRepositoryPort } from '../../domain/ports/WorkoutRepositoryPort.js';
import type { WorkoutPlan } from '../../domain/entities/WorkoutPlan.js';
import type { Exercise, WorkoutSchedule } from '../../../../domain/types.js';
import { redis } from '../../../../infrastructure/redis/RedisConnection.js';

export class PrismaWorkoutAdapter implements WorkoutRepositoryPort {
  constructor(private prisma: PrismaClient) {}

  async save(plan: WorkoutPlan, tx?: unknown): Promise<void> {
    const client = tx ? (tx as PrismaClient) : this.prisma;
    await client.workoutPlan.create({
      data: {
        id: plan.id,
        userId: plan.userId,
        name: plan.name,
        description: plan.description,
        exercises: plan.exercises as unknown as Prisma.InputJsonValue[],
        schedule: plan.schedule as unknown as Prisma.InputJsonValue,
      },
    });
  }

  async findByUserId(userId: string): Promise<WorkoutPlan[]> {
    const cacheKey = `cache:workout:${userId}`;
    let cached = await redis.get(cacheKey);

    if (cached !== null) {
      try {
        return JSON.parse(cached) as WorkoutPlan[];
      } catch (parseErr) {
        console.warn('Invalid cache for workout plans:', parseErr);
        // Fall through to DB
      }
    }

    const records = await this.prisma.workoutPlan.findMany({
      where: { userId },
      select: {
        id: true,
        userId: true,
        name: true,
        description: true,
        exercises: true,
        schedule: true,
      },
    });
    const domainPlans: WorkoutPlan[] = records.map((r) => ({
      id: r.id,
      userId: r.userId,
      name: r.name,
      description: r.description ?? undefined,
      exercises: r.exercises as unknown as Exercise[],
      schedule: r.schedule as unknown as WorkoutSchedule,
      status: (r as any).status ?? 'DRAFT',
    }));

    if (domainPlans.length > 0) {
      const cacheValue = JSON.stringify(domainPlans);
      await redis.set(cacheKey, cacheValue, { EX: 604800 });
    }

    return domainPlans;
  }

  async findById(id: string): Promise<WorkoutPlan | null> {
    const record = await this.prisma.workoutPlan.findUnique({
      where: { id },
      select: {
        id: true,
        userId: true,
        name: true,
        description: true,
        exercises: true,
        schedule: true,
      },
    });
    if (!record) return null;
    return {
      id: record.id,
      userId: record.userId,
      name: record.name,
      description: record.description ?? undefined,
      exercises: record.exercises as unknown as Exercise[],
      schedule: record.schedule as unknown as WorkoutSchedule,
      status: (record as any).status ?? 'draft',
    };
  }
}
