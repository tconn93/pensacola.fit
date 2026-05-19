/**
 * Saga handler for GENERATE_NUTRITION events (ADR-005).
 * Fetches/generates plan → persists → caches.
 * Runs within tx: on fail → rollback + BullMQ retry.
 * 
 * Dependencies injected (manual DI).
 * Idempotent: generator + repo handle dupes (UUID).
 * Observability: Manual OTel span (Phase 3).
 */

import type { SagaHandlerPort, OutboxEventData } from '../../domain/ports/SagaHandlerPort.js';
import type { NutritionPlanGeneratorPort } from '../../../nutrition/domain/ports/NutritionPlanGeneratorPort.js';
import type { NutritionRepositoryPort } from '../../../nutrition/domain/ports/NutritionRepositoryPort.js';
import type { Profile } from '../../../../domain/types.js';
import { redis } from '../../../../infrastructure/redis/RedisConnection.js';
import type { PrismaClient } from '@prisma/client';
import { trace } from '@opentelemetry/api';

export class GenerateNutritionSagaHandler implements SagaHandlerPort {
  private readonly tracer = trace.getTracer('nutrition-saga');

  constructor(
    private readonly generator: NutritionPlanGeneratorPort,
    private readonly nutritionRepo: NutritionRepositoryPort,
  ) {}

  async handle(eventData: OutboxEventData, tx: PrismaClient): Promise<void> {
    return this.tracer.startActiveSpan('generate-nutrition-plan', async (span) => {
      try {
        span.setAttributes({
          'user.id': eventData.aggregateId,
          'saga.event.type': eventData.type,
          'saga.event.payload.keys': Object.keys(eventData.payload || {}),
        });

        const payload = eventData.payload as { profile: Profile };
        if (!payload.profile) {
          const err = new Error('Missing profile in event payload');
          span.recordException(err);
          span.setStatus({ code: 2, message: err.message });
          throw err;
        }

        const input = {
          userId: eventData.aggregateId,
          profile: payload.profile,
        };

        const plan = await this.generator.generate(input);
        span.setAttribute('plan.days', plan.schedule?.durationDays ?? 0);

        await this.nutritionRepo.save(plan, tx);

        // Cache as array (multi-plan future-proof)
        const cacheKey = `cache:nutrition:${eventData.aggregateId}`;
        const cacheValue = JSON.stringify([plan]);
        await redis.set(cacheKey, cacheValue, { EX: 604800 }); // 7 days
        span.addEvent('nutrition.plan.cached');

        span.setStatus({ code: 0 });
      } catch (error) {
        if (error instanceof Error) {
          span.recordException(error);
          span.setStatus({ code: 2, message: error.message });
        }
        throw error;
      } finally {
        span.end();
      }
    });
  }
}