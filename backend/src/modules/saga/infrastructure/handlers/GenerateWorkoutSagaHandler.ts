/**
 * Saga handler for GENERATE_WORKOUT events (ADR-005).
 * Fetches/generates plan → persists → caches.
 * Runs within tx: on fail → rollback + BullMQ retry.
 * 
 * Dependencies injected (manual DI).
 * Idempotent: generator + repo handle dupes (UUID).
 * Observability: Manual OTel span (Phase 3).
 */

import type { SagaHandlerPort, OutboxEventData } from '../../domain/ports/SagaHandlerPort.js';
import type { PlanGeneratorPort, GenerateInput } from '../../../workout/domain/ports/PlanGeneratorPort.js';
import type { WorkoutRepositoryPort } from '../../../workout/domain/ports/WorkoutRepositoryPort.js';
import type { Profile } from '../../../../domain/types.js';
import { redis } from '../../../../infrastructure/redis/RedisConnection.js';
import type { PrismaClient } from '@prisma/client';
import { trace } from '@opentelemetry/api';

export class GenerateWorkoutSagaHandler implements SagaHandlerPort {
  private readonly tracer = trace.getTracer('workout-saga');

  constructor(
    private readonly generator: PlanGeneratorPort,
    private readonly workoutRepo: WorkoutRepositoryPort,
  ) {}

  async handle(eventData: OutboxEventData, tx: PrismaClient): Promise<void> {
    return this.tracer.startActiveSpan('generate-workout-plan', async (span) => {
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

        const input: GenerateInput = {
          userId: eventData.aggregateId,
          profile: payload.profile,
        };

        const plan = await this.generator.generate(input);
        span.setAttribute('plan.weeks', plan.schedule?.durationWeeks ?? 0);

        await this.workoutRepo.save(plan, tx);

        // Cache as array (multi-plan future-proof)
        const cacheKey = `cache:workout:${eventData.aggregateId}`;
        const cacheValue = JSON.stringify([plan]);
        await redis.set(cacheKey, cacheValue, { EX: 604800 }); // 7 days
        span.addEvent('workout.plan.cached');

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