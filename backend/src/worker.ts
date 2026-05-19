/**
 * Pensacola.Fit — Standalone BullMQ Worker
 * Runs without Express HTTP server. Deployed as a separate Fly.io app
 * (pensacola-fit-worker) for horizontal scaling independent of the API.
 */
import { PrismaClient } from '@prisma/client';
import admin from 'firebase-admin';
import { Worker } from 'bullmq';
import pino from 'pino';

import './otel';
import { redis } from './infrastructure/redis/RedisConnection.js';

import type { SagaHandlerPort } from './modules/saga/domain/ports/SagaHandlerPort.js';
import { PrismaWorkoutAdapter } from './modules/workout/infrastructure/adapters/PrismaWorkoutAdapter.js';
import { PrismaNutritionAdapter } from './modules/nutrition/infrastructure/adapters/PrismaNutritionAdapter.js';
import { PrismaOutboxAdapter } from './modules/user/infrastructure/adapters/PrismaOutboxAdapter.js';
import { AIPlanGeneratorAdapter } from './modules/workout/infrastructure/adapters/AIPlanGeneratorAdapter.js';
import { AINutritionPlanGeneratorAdapter } from './modules/nutrition/infrastructure/adapters/AINutritionPlanGeneratorAdapter.js';
import { GenerateWorkoutSagaHandler } from './modules/saga/infrastructure/handlers/GenerateWorkoutSagaHandler.js';
import { GenerateNutritionSagaHandler } from './modules/saga/infrastructure/handlers/GenerateNutritionSagaHandler.js';
import type { AIModelConfig } from './infrastructure/ai-provider.js';

const prisma = new PrismaClient();
const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

// ─── Firebase Admin ────────────────────────────
if (!admin.apps.length) {
  const serviceAccount = {
    projectId: process.env.FIREBASE_PROJECT_ID,
    privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n').replace(/\\\\n/g, '\n'),
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  };
  admin.initializeApp({ credential: admin.credential.cert(serviceAccount as admin.ServiceAccount) });
}

// ─── DI Wiring ──────────────────────────────────
const aiConfig: AIModelConfig = {
  provider: (process.env.AI_PROVIDER as AIModelConfig['provider']) ?? undefined,
};

const workoutGenerator = new AIPlanGeneratorAdapter(aiConfig);
const workoutRepo = new PrismaWorkoutAdapter(prisma);
const nutritionGenerator = new AINutritionPlanGeneratorAdapter(aiConfig);
const nutritionRepo = new PrismaNutritionAdapter(prisma);
const outboxAdapter = new PrismaOutboxAdapter(prisma);

const handlers = new Map<string, SagaHandlerPort>([
  ['GENERATE_WORKOUT', new GenerateWorkoutSagaHandler(workoutGenerator, workoutRepo)],
  ['GENERATE_NUTRITION', new GenerateNutritionSagaHandler(nutritionGenerator, nutritionRepo)],
]);

// ─── Saga Worker ────────────────────────────────
const sagaWorker = new Worker(
  'saga',
  async (job) => {
    const { outboxEventId } = job.data as { outboxEventId: string };
    await prisma.$transaction(async (txClient) => {
      const event = await outboxAdapter.findByIdForUpdate(outboxEventId, txClient);
      if (!event || event.status !== 'PENDING') {
        logger.info({ outboxEventId }, 'Event already processed or invalid');
        return;
      }
      const handler = handlers.get(event.type);
      if (!handler) {
        throw new Error(`No handler for saga type: ${event.type}`);
      }
      await handler.handle(
        {
          aggregateId: event.aggregateId,
          type: event.type,
          payload: event.payload,
        },
        txClient as any,
      );
      await outboxAdapter.markProcessed(event.id, txClient);
      logger.info({ outboxEventId }, 'Saga processed');
    });
  },
  {
    connection: { url: process.env.REDIS_URL! },
    concurrency: 5,
  },
);

sagaWorker.on('completed', (job) =>
  logger.info({ jobId: job.id }, 'Saga job completed'),
);
sagaWorker.on('failed', (job, err) =>
  logger.error({ jobId: job?.id, err }, 'Saga job failed'),
);

// ─── Startup / Shutdown ────────────────────────
await redis.connect();
logger.info('Worker: Redis connected');
logger.info('Worker: Polling saga queue');

const shutdown = async () => {
  logger.info('Worker: Shutting down...');
  await sagaWorker.close();
  await prisma.$disconnect();
  await redis.disconnect();
  process.exit(0);
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
