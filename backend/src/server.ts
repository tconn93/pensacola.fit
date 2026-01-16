import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import admin from 'firebase-admin';
import OpenAI from 'openai';
import { Worker } from 'bullmq';
import pino from 'pino';
import './otel';
import { sagaQueue } from './infrastructure/bullmq/SagaQueue.js';
import { redis } from './infrastructure/redis/RedisConnection.js';
import type { UserRepositoryPort } from './modules/user/domain/ports/UserRepositoryPort.js';
import type { OutboxRepositoryPort } from './domain/ports/OutboxRepositoryPort.js';
import { PrismaUserAdapter } from './modules/user/infrastructure/adapters/PrismaUserAdapter.js';
import { PrismaOutboxAdapter } from './modules/user/infrastructure/adapters/PrismaOutboxAdapter.js';
import { OnboardUserUseCase } from './modules/user/application/use-cases/OnboardUserUseCase.js';
import type { WorkoutRepositoryPort } from './modules/workout/domain/ports/WorkoutRepositoryPort.js';
import { PrismaWorkoutAdapter } from './modules/workout/infrastructure/adapters/PrismaWorkoutAdapter.js';
import type { NutritionRepositoryPort } from './modules/nutrition/domain/ports/NutritionRepositoryPort.js';
import { PrismaNutritionAdapter } from './modules/nutrition/infrastructure/adapters/PrismaNutritionAdapter.js';
import type { SagaHandlerPort } from './modules/saga/domain/ports/SagaHandlerPort.js';
import { GenerateWorkoutSagaHandler } from './modules/saga/infrastructure/handlers/GenerateWorkoutSagaHandler.js';
import { GenerateNutritionSagaHandler } from './modules/saga/infrastructure/handlers/GenerateNutritionSagaHandler.js';
import { OpenAIPlanGeneratorAdapter } from './modules/workout/infrastructure/adapters/OpenAIPlanGeneratorAdapter.js';
import { OpenAINutritionPlanGeneratorAdapter } from './modules/nutrition/infrastructure/adapters/OpenAINutritionPlanGeneratorAdapter.js';

const app = express();
const prisma = new PrismaClient();

const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: process.env.NODE_ENV === 'development' ? {
    target: 'pino-pretty',
    options: {
      colorize: true,
      translateTime: 'SYS:standard',
      ignore: 'pid,hostname',
    },
  } : undefined,
});

// Firebase Admin init (singleton)
if (!admin.apps.length) {
  const serviceAccount = {
    projectId: process.env.FIREBASE_PROJECT_ID,
    privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\\\n/g, '\\n').replace(/\\n/g, '\\n'),
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  };
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount as admin.ServiceAccount),
  });
  logger.info('Firebase Admin initialized');
}

// Security middleware
app.use(helmet());
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:19006', 'http://localhost:8081', 'http://localhost:3001'], // added frontend
  credentials: true,
}));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Auth middleware
interface AuthRequest extends Request {
  user?: admin.auth.DecodedIdToken;
}

const authMiddleware = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized: Bearer token required' });
    }
    const idToken = authHeader.slice(7);
    const decodedToken = await admin.auth().verifyIdToken(idToken, true);
    req.user = decodedToken;
    next();
  } catch (error: any) {
    logger.error({ err: error }, 'Auth middleware failed');
    res.status(401).json({ error: 'Invalid token' });
  }
};

// Error handling middleware
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  logger.error({ err: err.stack });
  res.status(500).json({ error: 'Something went wrong!' });
});

// Health check
app.get('/health', async (req: Request, res: Response) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'OK', timestamp: new Date().toISOString() });
  } catch (error) {
    logger.error({ err: error }, 'Health check DB failed');
    res.status(500).json({ error: 'DB connection failed' });
  }
});

// Basic users list (TODO: secure)
app.get('/users', async (req: Request, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      select: { id: true, email: true, createdAt: true }
    });
    res.json(users);
  } catch (error: any) {
    logger.error({ err: error }, 'Failed to fetch users');
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// Auth: Signup - Creates Firebase + Prisma user
const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

app.post('/auth/signup', async (req: Request, res: Response) => {
  try {
    const { email, password } = signupSchema.parse(req.body);

    const userRecord = await admin.auth().createUser({
      email,
      password,
    });

    // Create/link Prisma user
    await prisma.user.upsert({
      where: { firebaseUid: userRecord.uid },
      update: {},
      create: {
        firebaseUid: userRecord.uid,
        email: userRecord.email!,
      },
    });

    logger.info({ uid: userRecord.uid }, 'User signed up');
    res.status(201).json({
      uid: userRecord.uid,
      email: userRecord.email,
      message: 'User created successfully. Proceed to onboard profile.',
    });
  } catch (error: any) {
    if (error.code === 'auth/email-already-exists') {
      res.status(409).json({ error: 'Email already in use' });
    } else {
      logger.error({ err: error }, 'Signup error');
      res.status(500).json({ error: error.message || 'Signup failed' });
    }
  }
});

// Auth: Verify ID Token
const verifySchema = z.object({
  idToken: z.string(),
});

app.post('/auth/verify', async (req: Request, res: Response) => {
  try {
    const { idToken } = verifySchema.parse(req.body);
    const decodedToken = await admin.auth().verifyIdToken(idToken);
    res.json({
      uid: decodedToken.uid,
      email: decodedToken.email,
      emailVerified: decodedToken.email_verified,
    });
  } catch (error: any) {
    logger.error({ err: error }, 'Verify ID token error');
    res.status(401).json({ error: error.message || 'Invalid token' });
  }
});

// DI Wiring
const userRepo: UserRepositoryPort = new PrismaUserAdapter(prisma);
const outboxRepo: OutboxRepositoryPort = new PrismaOutboxAdapter(prisma);
const onboardUseCase = new OnboardUserUseCase(userRepo, outboxRepo, prisma);

const openaiClient = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,
});

const workoutGenerator = new OpenAIPlanGeneratorAdapter(openaiClient);
const workoutRepoGlobal: WorkoutRepositoryPort = new PrismaWorkoutAdapter(prisma);

const nutritionGenerator = new OpenAINutritionPlanGeneratorAdapter(openaiClient);
const nutritionRepoGlobal: NutritionRepositoryPort = new PrismaNutritionAdapter(prisma);

const handlers = new Map<string, SagaHandlerPort>([
  ['GENERATE_WORKOUT', new GenerateWorkoutSagaHandler(workoutGenerator, workoutRepoGlobal)],
  ['GENERATE_NUTRITION', new GenerateNutritionSagaHandler(nutritionGenerator, nutritionRepoGlobal)],
]);

const outboxAdapter = new PrismaOutboxAdapter(prisma);

// Phase 2.1: Onboard User (Profile + Outbox + Queue)
app.post('/users/onboard', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user?.uid) {
      return res.status(401).json({ error: 'No user in token' });
    }
    const { profile } = req.body;
    const result = await onboardUseCase.execute(req.user.uid, profile);
    res.json(result);

    // Post-tx: publish to BullMQ (idempotent jobId)
    if (result.success && result.outboxEventId) {
      await sagaQueue.add('process', { outboxEventId: result.outboxEventId }, {
        jobId: result.outboxEventId,
      });
      logger.info({ outboxEventId: result.outboxEventId }, 'Saga job queued');
    }
  } catch (error: any) {
    if (error.name === 'ZodError') {
      res.status(400).json({ error: error.issues });
    } else if (error.code === 'P2025') {
      res.status(404).json({ error: 'User profile not initialized. Complete signup first.' });
    } else {
      logger.error({ err: error }, 'Onboard error');
      res.status(500).json({ error: error.message || 'Internal error' });
    }
  }
});

// Phase 2.2: Workout Plans (cached)
app.get('/workouts/plans', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user?.uid) {
      return res.status(401).json({ error: 'No user in token' });
    }
    const workoutRepo: WorkoutRepositoryPort = new PrismaWorkoutAdapter(prisma);
    const plans = await workoutRepo.findByUserId(req.user.uid);
    res.json(plans);
  } catch (error: any) {
    logger.error({ err: error }, 'Get workout plans error');
    res.status(500).json({ error: error.message || 'Failed to fetch plans' });
  }
});

// Phase 2.4: Nutrition Plans (cached)
app.get('/nutrition/plans', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user?.uid) {
      return res.status(401).json({ error: 'No user in token' });
    }
    const nutritionRepo: NutritionRepositoryPort = new PrismaNutritionAdapter(prisma);
    const plans = await nutritionRepo.findByUserId(req.user.uid);
    res.json(plans);
  } catch (error: any) {
    logger.error({ err: error }, 'Get nutrition plans error');
    res.status(500).json({ error: error.message || 'Failed to fetch nutrition plans' });
  }
});

const PORT = Number(process.env.PORT) || 3001;

// Startup
await redis.connect();
logger.info('Redis connected');

app.listen(PORT, '0.0.0.0', () => {
  logger.info({ port: PORT }, 'Server running');
});

// Saga Worker (ADR-005)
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
      const err = new Error(`No handler for saga type: ${event.type}`);
      logger.error({ eventType: event.type }, err.message);
      throw err;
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

sagaWorker.on('completed', (job) => {
  logger.info({ jobId: job.id }, 'Saga job completed');
});

sagaWorker.on('failed', (job, err) => {
  logger.error({ jobId: job?.id, err }, 'Saga job failed');
});

process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, closing...');
  await sagaWorker.close();
  await prisma.$disconnect();
  await redis.disconnect();
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received, closing...');
  await sagaWorker.close();
  await prisma.$disconnect();
  await redis.disconnect();
  process.exit(0);
});