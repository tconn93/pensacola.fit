/**
 * Prisma adapter for NutritionRepositoryPort.
 * Maps domain MealPlan ↔ Prisma Json fields.
 * Transparent caching (Redis TTL 7d, fetch-on-miss).
 * Explicit selects for perf.
 * 
 * SOLID: ISP (repo only), type-safe mapping.
 */
import { PrismaClient } from '@prisma/client';
import type { Prisma } from '@prisma/client';
import type { NutritionRepositoryPort } from '../../domain/ports/NutritionRepositoryPort.js';
import type { MealPlan } from '../../domain/entities/MealPlan.js';
import type { Meal, MealSchedule } from '../../../../domain/types.js';
import { redis } from '../../../../infrastructure/redis/RedisConnection.js';

export class PrismaNutritionAdapter implements NutritionRepositoryPort {
  constructor(private prisma: PrismaClient) {}

  async save(plan: MealPlan, tx?: unknown): Promise<void> {
    const client = tx ? (tx as PrismaClient) : this.prisma;
    await client.mealPlan.create({
      data: {
        id: plan.id,
        userId: plan.userId,
        name: plan.name,
        meals: plan.meals as unknown as Prisma.InputJsonValue[],
        groceryList: plan.groceryList as Prisma.InputJsonValue,
        schedule: plan.schedule as unknown as Prisma.InputJsonValue,
      },
    });
  }

  async findByUserId(userId: string): Promise<MealPlan[]> {
    const cacheKey = `cache:nutrition:${userId}`;
    let cached = await redis.get(cacheKey);

    if (cached !== null) {
      try {
        return JSON.parse(cached) as MealPlan[];
      } catch (parseErr) {
        console.warn('Invalid cache for nutrition plans:', parseErr);
        // Fall through to DB
      }
    }

    const records = await this.prisma.mealPlan.findMany({
      where: { userId },
      select: {
        id: true,
        userId: true,
        name: true,
        meals: true,
        groceryList: true,
        schedule: true,
      },
    });
    const domainPlans: MealPlan[] = records.map((r) => ({
      id: r.id,
      userId: r.userId,
      name: r.name,
      meals: r.meals as unknown as Meal[],
      groceryList: r.groceryList as unknown as string[],
      schedule: r.schedule as unknown as MealSchedule,
      status: (r as any).status ?? 'DRAFT',
    }));

    if (domainPlans.length > 0) {
      const cacheValue = JSON.stringify(domainPlans);
      await redis.set(cacheKey, cacheValue, { EX: 604800 });
    }

    return domainPlans;
  }

  async findById(id: string): Promise<MealPlan | null> {
    const record = await this.prisma.mealPlan.findUnique({
      where: { id },
      select: {
        id: true,
        userId: true,
        name: true,
        meals: true,
        groceryList: true,
        schedule: true,
      },
    });
    if (!record) return null;
    return {
      id: record.id,
      userId: record.userId,
      name: record.name,
      meals: record.meals as unknown as Meal[],
      groceryList: record.groceryList as unknown as string[],
      schedule: record.schedule as unknown as MealSchedule,
      status: (record as any).status ?? 'DRAFT',
    };
  }
}
