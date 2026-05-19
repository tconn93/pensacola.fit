/**
 * Pensacola.Fit — GO-LIVE API Server
 * Express.js with hexagonal architecture, Prisma ORM, BullMQ sagas.
 * Route modules mounted under /api.
 */
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { PrismaClient } from '@prisma/client';
import admin from 'firebase-admin';
import { Worker, Queue } from 'bullmq';
import pino from 'pino';

import './otel';
import { redis } from './infrastructure/redis/RedisConnection.js';
import { errorHandler } from './infrastructure/middleware/errorHandler.js';

// DI wiring for saga handlers
import type { SagaHandlerPort } from './modules/saga/domain/ports/SagaHandlerPort.js';
import { PrismaWorkoutAdapter } from './modules/workout/infrastructure/adapters/PrismaWorkoutAdapter.js';
import { PrismaNutritionAdapter } from './modules/nutrition/infrastructure/adapters/PrismaNutritionAdapter.js';
import { PrismaOutboxAdapter } from './modules/user/infrastructure/adapters/PrismaOutboxAdapter.js';
import { AIPlanGeneratorAdapter } from './modules/workout/infrastructure/adapters/AIPlanGeneratorAdapter.js';
import { AINutritionPlanGeneratorAdapter } from './modules/nutrition/infrastructure/adapters/AINutritionPlanGeneratorAdapter.js';
import { GenerateWorkoutSagaHandler } from './modules/saga/infrastructure/handlers/GenerateWorkoutSagaHandler.js';
import { GenerateNutritionSagaHandler } from './modules/saga/infrastructure/handlers/GenerateNutritionSagaHandler.js';
import type { AIModelConfig } from './infrastructure/ai-provider.js';

// Route modules
import userRoutes from './modules/user/presentation/routes.js';
import brandingRoutes from './modules/branding/presentation/routes.js';
import workoutRoutes from './modules/workout/presentation/routes.js';
import exerciseRoutes from './modules/exercise/presentation/routes.js';
import youtubeImportRoutes from './modules/exercise/presentation/youtube.js';
import nutritionRoutes from './modules/nutrition/presentation/routes.js';
import habitRoutes from './modules/habit/presentation/routes.js';
import messagingRoutes from './modules/messaging/presentation/routes.js';
import calendarRoutes from './modules/calendar/presentation/routes.js';
import icalRoutes from './modules/calendar/presentation/ical.js';
import paymentRoutes from './modules/payment/presentation/routes.js';
import challengeRoutes from './modules/challenge/presentation/routes.js';
import progressRoutes from './modules/progress/presentation/routes.js';
import integrationRoutes from './modules/integration/presentation/routes.js';
import notificationRoutes from './modules/notification/presentation/routes.js';
import aiBuilderRoutes from './modules/ai-builder/presentation/routes.js';
import invitationRoutes from './modules/user/presentation/invitations.js';
import communityRoutes from './modules/community/presentation/routes.js';
import wodRoutes from './modules/wod/presentation/routes.js';
import motivationalRoutes from './modules/notification/presentation/motivational-routes.js';
import reactionRoutes from './modules/reaction/presentation/routes.js';
import badgeRoutes from './modules/badge/presentation/routes.js';
import videoRoutes from './modules/video/presentation/routes.js';
import exportRoutes from './modules/export/presentation/routes.js';
import assessmentRoutes from './modules/assessment/presentation/routes.js';
import consentRoutes from './modules/consent/presentation/routes.js';

const app = express();
const prisma = new PrismaClient();

const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: process.env.NODE_ENV === 'development' ? {
    target: 'pino-pretty',
    options: { colorize: true, translateTime: 'SYS:standard', ignore: 'pid,hostname' },
  } : undefined,
});

// ─── Firebase Admin ────────────────────────────
if (!admin.apps.length) {
  const serviceAccount = {
    projectId: process.env.FIREBASE_PROJECT_ID,
    privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\\\n/g, '\n').replace(/\\n/g, '\n'),
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  };
  admin.initializeApp({ credential: admin.credential.cert(serviceAccount as admin.ServiceAccount) });
  logger.info('Firebase Admin initialized');
}

// ─── Security Middleware ────────────────────────
app.use(helmet());
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:19006', 'http://localhost:8081', 'http://localhost:3001'],
  credentials: true,
}));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 100, standardHeaders: true, legacyHeaders: false }));

// ─── Stripe Webhook (raw body BEFORE json parser) ─
// Must be mounted before express.json() to receive the raw body for signature verification.
// The Prisma client is used to sync subscription/payment state from Stripe events.
app.post(
  '/api/payments/webhook',
  express.raw({ type: 'application/json' }),
  async (req, res) => {
    let event: any;
    try {
      const signature = req.headers['stripe-signature'] as string;
      if (!signature) {
        logger.warn('Webhook received without stripe-signature header');
        return res.status(400).json({ error: 'Missing stripe-signature header' });
      }

      // Lazy-import so we don't crash startup if Stripe isn't configured yet
      const { verifyWebhookEvent, processWebhookEvent } = await import('./infrastructure/stripe.js');

      event = verifyWebhookEvent(req.body, signature);

      const handled = await processWebhookEvent(event, { prisma });
      logger.info({ type: event.type, eventId: event.id, handled }, 'Stripe webhook processed');

      res.json({ received: true });
    } catch (error: any) {
      logger.error({ err: error, type: event?.type }, 'Webhook error');
      res.status(400).json({ error: error.message });
    }
  },
);

// ─── Body Parsing ──────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ─── Health Check ──────────────────────────────
app.get('/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'OK', timestamp: new Date().toISOString() });
  } catch (error) {
    logger.error({ err: error }, 'Health check DB failed');
    res.status(500).json({ error: 'DB connection failed' });
  }
});

// ─── API Routes ────────────────────────────────
app.use('/api', userRoutes);
app.use('/api', brandingRoutes);
app.use('/api', workoutRoutes);
app.use('/api', exerciseRoutes);
app.use('/api', youtubeImportRoutes);
app.use('/api', nutritionRoutes);
app.use('/api', habitRoutes);
app.use('/api', messagingRoutes);
app.use('/api', calendarRoutes);
app.use('/api', icalRoutes);
app.use('/api', paymentRoutes);
app.use('/api', challengeRoutes);
app.use('/api', progressRoutes);
app.use('/api', integrationRoutes);
app.use('/api', notificationRoutes);
app.use('/api', aiBuilderRoutes);
app.use('/api', invitationRoutes);
app.use('/api', communityRoutes);
app.use('/api', wodRoutes);
app.use('/api', motivationalRoutes);
app.use('/api', reactionRoutes);
app.use('/api', badgeRoutes);
app.use('/api', videoRoutes);
app.use('/api', exportRoutes);
app.use('/api', assessmentRoutes);
app.use('/api', consentRoutes);

// ─── Global Error Handler ──────────────────────
app.use(errorHandler);

// ─── Saga Worker (ADR-005) ─────────────────────
const aiConfig: AIModelConfig = {
  provider: (process.env.AI_PROVIDER as AIModelConfig['provider']) ?? undefined,
};

const workoutGenerator = new AIPlanGeneratorAdapter(aiConfig);
const workoutRepoGlobal = new PrismaWorkoutAdapter(prisma);
const nutritionGenerator = new AINutritionPlanGeneratorAdapter(aiConfig);
const nutritionRepoGlobal = new PrismaNutritionAdapter(prisma);
const outboxAdapter = new PrismaOutboxAdapter(prisma);

const handlers = new Map<string, SagaHandlerPort>([
  ['GENERATE_WORKOUT', new GenerateWorkoutSagaHandler(workoutGenerator, workoutRepoGlobal)],
  ['GENERATE_NUTRITION', new GenerateNutritionSagaHandler(nutritionGenerator, nutritionRepoGlobal)],
]);

const sagaWorker = new Worker('saga', async (job) => {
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
    await handler.handle({
      aggregateId: event.aggregateId,
      type: event.type,
      payload: event.payload,
    }, txClient as any);
    await outboxAdapter.markProcessed(event.id, txClient);
    logger.info({ outboxEventId }, 'Saga processed');
  });
}, { connection: { url: process.env.REDIS_URL! } });

sagaWorker.on('completed', (job) => logger.info({ jobId: job.id }, 'Saga job completed'));
sagaWorker.on('failed', (job, err) => logger.error({ jobId: job?.id, err }, 'Saga job failed'));

// ─── Startup / Shutdown ────────────────────────
const PORT = Number(process.env.PORT) || 3001;

await redis.connect();
logger.info('Redis connected');

// ─── Motivational Scheduler ──────────────────────
const motivationalQueue = new Queue('motivational', { connection: { url: process.env.REDIS_URL! } });
const { scheduleMotivationalChecks } = await import('./infrastructure/motivational-scheduler.js');
scheduleMotivationalChecks(motivationalQueue);

// ─── Data Retention (GDPR/HIPAA) ────────────────────
const retentionQueue = new Queue('data-retention', { connection: { url: process.env.REDIS_URL! } });
const { runRetentionCleanup } = await import('./infrastructure/data-retention.js');

// Worker to execute retention cleanup jobs
const retentionWorker = new Worker('data-retention', async (_job) => {
  logger.info('Running data retention cleanup...');
  const result = await runRetentionCleanup(prisma);
  logger.info({ result }, 'Data retention cleanup completed');
}, {
  connection: { url: process.env.REDIS_URL! },
});

retentionWorker.on('completed', (job) => logger.info({ jobId: job.id }, 'Retention cleanup job completed'));
retentionWorker.on('failed', (job, err) => logger.error({ jobId: job?.id, err }, 'Retention cleanup job failed'));

// Schedule weekly cleanup (Sunday at 3am)
retentionQueue.getRepeatableJobs().then(jobs => {
  for (const job of jobs) {
    if (job.name === 'retention-cleanup') {
      retentionQueue.removeRepeatableByKey(job.key).catch(() => {});
    }
  }
}).then(() => {
  retentionQueue.add('retention-cleanup', {}, {
    repeat: { pattern: '0 3 * * 0' }, // Sunday at 3am
    removeOnComplete: true,
    removeOnFail: 100,
  }).then(() => {
    logger.info('Data retention cleanup scheduled (weekly, Sunday 3am)');
  }).catch((err: Error) => {
    logger.error({ err }, 'Failed to schedule retention cleanup');
  });
}).catch((err: Error) => {
  logger.error({ err }, 'Failed to clean up repeatable retention jobs');
});

// ─── Data Deletion Worker (GDPR Right-to-Delete) ──
const deletionWorker = new Worker('data-deletion', async (job) => {
  const { userId } = job.data as { userId: string; requestedBy: string; reason: string };
  logger.info({ jobId: job.id, userId }, 'Processing data deletion job');
  try {
    const { deleteUserData } = await import('./infrastructure/data-deletion.js');
    const result = await deleteUserData(userId, prisma);
    logger.info({ jobId: job.id, userId, result }, 'Data deletion job completed');
  } catch (err) {
    logger.error({ jobId: job.id, userId, err }, 'Data deletion job failed');
    throw err;
  }
}, {
  connection: { url: process.env.REDIS_URL! },
  concurrency: 2,
});

deletionWorker.on('completed', (job) => logger.info({ jobId: job.id }, 'Data deletion job completed'));
deletionWorker.on('failed', (job, err) => logger.error({ jobId: job?.id, err }, 'Data deletion job failed'));

app.listen(PORT, '0.0.0.0', () => {
  logger.info({ port: PORT }, 'Server running');
});

const shutdown = async () => {
  logger.info('Shutting down...');
  await sagaWorker.close();
  await deletionWorker.close();
  await retentionWorker.close();
  await motivationalQueue.close();
  await retentionQueue.close();
  await prisma.$disconnect();
  await redis.disconnect();
  process.exit(0);
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
