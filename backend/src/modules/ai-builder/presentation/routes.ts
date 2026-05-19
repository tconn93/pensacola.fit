/**
 * AI Builder routes — conversational AI generation with streaming.
 * POST  /api/ai/generate-workout      — conversational workout generation (Vercel AI SDK streaming)
 * POST  /api/ai/generate-meal-plan    — conversational meal plan generation (Vercel AI SDK streaming)
 * POST  /api/ai/save-workout          — save AI-generated workout plan as draft
 * POST  /api/ai/save-meal-plan        — save AI-generated meal plan as draft
 * PUT   /api/ai/plans/:id/status      — change plan status (coach review workflow)
 * GET   /api/ai/history               — coach's AI generation history
 * GET   /api/ai/prompt-templates      — coach's saved prompt templates
 * POST  /api/ai/prompt-templates      — save prompt template
 */
import { Router } from 'express';
import type { Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import pino from 'pino';
import { streamText } from 'ai';
import { trace } from '@opentelemetry/api';

import { authMiddleware, type AuthRequest } from '../../../infrastructure/middleware/auth.js';
import { requireRole } from '../../../infrastructure/middleware/requireRole.js';
import { validate } from '../../../infrastructure/middleware/validate.js';
import { getAIModel, type AIModelConfig } from '../../../infrastructure/ai-provider.js';
import { buildWorkoutPrompts } from '../../../infrastructure/prompts/workout-generation.js';
import { buildMealPlanPrompts } from '../../../infrastructure/prompts/meal-plan-generation.js';
import {
  generateWorkoutSchema,
  generateMealPlanSchema,
  savePromptTemplateSchema,
  aiHistoryQuerySchema,
} from './validators.js';

const router = Router();
const prisma = new PrismaClient();
const logger = pino({ level: process.env.LOG_LEVEL || 'info' });
const tracer = trace.getTracer('ai-builder');

// ─── RATE LIMITER ────────────────────────────────
// Per-coach in-memory rate limiter: max 10 AI generations per 60s window
const aiRateLimitMap = new Map<string, { count: number; resetAt: number }>();
const AI_RATE_LIMIT_MAX = 10;
const AI_RATE_LIMIT_WINDOW_MS = 60_000;

function checkAiRateLimit(coachId: string): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  let entry = aiRateLimitMap.get(coachId);

  if (!entry || now > entry.resetAt) {
    entry = { count: 1, resetAt: now + AI_RATE_LIMIT_WINDOW_MS };
    aiRateLimitMap.set(coachId, entry);
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (entry.count >= AI_RATE_LIMIT_MAX) {
    const retryAfterSeconds = Math.ceil((entry.resetAt - now) / 1000);
    return { allowed: false, retryAfterSeconds };
  }

  entry.count++;
  return { allowed: true, retryAfterSeconds: 0 };
}

// Periodic cleanup of stale rate limit entries
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of aiRateLimitMap) {
    if (now > entry.resetAt) aiRateLimitMap.delete(key);
  }
}, 60_000).unref();

// ─── SSE HELPERS ──────────────────────────────────

function sse(res: Response, data: Record<string, unknown>): void {
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}

function buildDefaultProfile(clientProfile?: Record<string, unknown>): {
  name: string;
  age: number;
  weightKg: number;
  heightCm: number;
  goals: string[];
  fitnessLevel: 'beginner' | 'intermediate' | 'advanced';
  preferences?: Record<string, unknown>;
} {
  return {
    name: (clientProfile?.name as string) || 'Client',
    age: (clientProfile?.age as number) || 30,
    weightKg: (clientProfile?.weightKg as number) || 80,
    heightCm: (clientProfile?.heightCm as number) || 175,
    goals: (clientProfile?.goals as string[]) || ['generalFitness'],
    fitnessLevel: (clientProfile?.fitnessLevel as 'beginner' | 'intermediate' | 'advanced') || 'intermediate',
      preferences: clientProfile || {},
  };
}

// ─── AI HISTORY & PROMPT TEMPLATES ─────────────

router.get('/ai/history', authMiddleware, requireRole('COACH', 'ADMIN'), validate({ query: aiHistoryQuerySchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const { cursor, limit, category } = req.query as any;
    const where: any = {};

    if (category === 'workout') {
      where.coachId = user.id;
    } else if (category === 'meal-plan') {
      where.coachId = user.id;
    }

    // AI history is derived from generated workout/meal plans
    const [recentWorkouts, recentMealPlans] = await Promise.all([
      prisma.workoutPlan.findMany({
        where: { coachId: user.id },
        orderBy: { generatedAt: 'desc' },
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        take: limit,
        select: { id: true, name: true, description: true, generatedAt: true },
      }),
      prisma.mealPlan.findMany({
        where: { coachId: user.id },
        orderBy: { generatedAt: 'desc' },
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        take: limit,
        select: { id: true, name: true, generatedAt: true },
      }),
    ]);

    res.json({
      workouts: recentWorkouts,
      mealPlans: recentMealPlans,
    });
  } catch (error) {
    next(error);
  }
});

router.get('/ai/prompt-templates', authMiddleware, requireRole('COACH', 'ADMIN'), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({
      where: { firebaseUid: req.user.uid },
      select: { id: true, profile: true },
    });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const prefs = (user.profile as any)?.preferences || {};
    const templates = prefs.aiPromptTemplates || [];

    res.json(templates);
  } catch (error) {
    next(error);
  }
});

router.post('/ai/prompt-templates', authMiddleware, requireRole('COACH', 'ADMIN'), validate({ body: savePromptTemplateSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true, profile: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const prefs = (user.profile as any)?.preferences || {};
    const templates = prefs.aiPromptTemplates || [];
    const newTemplate = {
      id: `tmpl_${Date.now()}`,
      ...req.body,
      createdAt: new Date().toISOString(),
    };
    templates.push(newTemplate);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        profile: {
          ...(user.profile as any),
          preferences: { ...prefs, aiPromptTemplates: templates },
        },
      },
    });

    res.status(201).json(newTemplate);
  } catch (error) {
    next(error);
  }
});

// ─── SAVE AI-GENERATED PLANS ──────────────────

router.post('/ai/save-workout', authMiddleware, requireRole('COACH', 'ADMIN'), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const coach = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!coach) return res.status(404).json({ error: 'Coach not found' });

    const { name, description, exercises, schedule, clientId } = req.body;

    if (!name || !exercises || !schedule) {
      return res.status(400).json({ error: 'name, exercises, and schedule are required' });
    }

    const plan = await prisma.workoutPlan.create({
      data: {
        userId: clientId || coach.id,
        name,
        description,
        exercises: exercises as any[],
        schedule: schedule as any,
        coachId: coach.id,
        status: 'DRAFT',
        isTemplate: !clientId,
      },
    });

    res.status(201).json({ plan, message: 'Workout plan saved as draft' });
  } catch (error) {
    next(error);
  }
});

router.post('/ai/save-meal-plan', authMiddleware, requireRole('COACH', 'ADMIN'), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const coach = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!coach) return res.status(404).json({ error: 'Coach not found' });

    const { name, meals, groceryList, schedule, clientId } = req.body;

    if (!name || !meals || !schedule) {
      return res.status(400).json({ error: 'name, meals, and schedule are required' });
    }

    const plan = await prisma.mealPlan.create({
      data: {
        userId: clientId || coach.id,
        name,
        meals: meals as any[],
        groceryList: (groceryList || {}) as any,
        schedule: schedule as any,
        coachId: coach.id,
        status: 'DRAFT',
        isTemplate: !clientId,
      },
    });

    res.status(201).json({ plan, message: 'Meal plan saved as draft' });
  } catch (error) {
    next(error);
  }
});

// ─── PLAN STATUS MANAGEMENT ────────────────────

router.put('/ai/plans/:id/status', authMiddleware, requireRole('COACH', 'ADMIN'), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const coach = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!coach) return res.status(404).json({ error: 'Coach not found' });

    const { status } = req.body;
    if (!['DRAFT', 'REVIEW', 'PUBLISHED'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status. Must be DRAFT, REVIEW, or PUBLISHED.' });
    }

    // Try to update a workout plan first, then a meal plan
    const workoutPlan = await prisma.workoutPlan.findUnique({ where: { id: req.params.id } });
    if (workoutPlan) {
      const updated = await prisma.workoutPlan.update({
        where: { id: req.params.id },
        data: { status },
      });
      return res.json({ plan: updated, message: `Workout plan status updated to ${status}` });
    }

    const mealPlan = await prisma.mealPlan.findUnique({ where: { id: req.params.id } });
    if (mealPlan) {
      const updated = await prisma.mealPlan.update({
        where: { id: req.params.id },
        data: { status },
      });
      return res.json({ plan: updated, message: `Meal plan status updated to ${status}` });
    }

    res.status(404).json({ error: 'Plan not found' });
  } catch (error) {
    next(error);
  }
});

// ─── STREAMING AI GENERATION ───────────────────

router.post('/ai/generate-workout', authMiddleware, requireRole('COACH', 'ADMIN'), validate({ body: generateWorkoutSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { prompt, profile: clientProfile, provider, model: explicitModel } = req.body;

    // Rate limiting
    const coachId = req.user!.uid;
    const rateCheck = checkAiRateLimit(coachId);
    if (!rateCheck.allowed) {
      res.setHeader('Retry-After', String(rateCheck.retryAfterSeconds));
      return res.status(429).json({
        error: 'Too many AI generation requests. Please wait before trying again.',
        retryAfterSeconds: rateCheck.retryAfterSeconds,
      });
    }

    logger.info({ prompt: prompt.slice(0, 100), provider }, 'AI workout generation requested');

    // Build the AI model config, respecting coach preferences
    const aiConfig: AIModelConfig = {
      provider: provider ?? (process.env.AI_PROVIDER as AIModelConfig['provider']) ?? undefined,
      model: explicitModel ?? undefined,
    };

    const model = getAIModel(aiConfig);

    // Build profile from request (or defaults)
    const profile = buildDefaultProfile(clientProfile);

    // Build prompts with coach's custom prompt embedded
    const { system, user } = buildWorkoutPrompts(profile, {
      userSuffix: `\n\nCoach's custom instructions: ${prompt}\n\nGenerate a comprehensive workout plan as structured markdown with exercises, sets, reps, rest periods, and a weekly schedule.`,
    });

    // Set SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');

    // OTEL span for AI generation
    const span = tracer.startSpan('ai.generate.workout', {
      attributes: {
        'ai.provider': aiConfig.provider || 'default',
        'ai.model': explicitModel || 'default',
        'ai.prompt.length': prompt.length,
      },
    });

    const startTime = Date.now();
    let totalTokens = 0;

    try {
      sse(res, { type: 'start', model: explicitModel || 'default', provider: aiConfig.provider || 'default' });

      const result = streamText({
        model,
        system,
        prompt: user,
        temperature: 0.7,
      });

      // Stream tokens to the client
      for await (const textPart of result.textStream) {
        totalTokens++;
        sse(res, { type: 'token', content: textPart });
      }

      // Collect final usage stats
      const finishReason = await result.finishReason;
      const usage = await result.usage;

      const durationMs = Date.now() - startTime;

      sse(res, {
        type: 'done',
        stats: {
          totalTokens,
          durationMs,
          finishReason,
          usage: usage ? { promptTokens: usage.promptTokens, completionTokens: usage.completionTokens } : undefined,
        },
      });

      span.setAttributes({
        'ai.tokens.total': totalTokens,
        'ai.duration_ms': durationMs,
        'ai.finish_reason': finishReason || 'unknown',
      });
      span.setStatus({ code: 0 }); // OK
    } catch (streamError: any) {
      span.setStatus({ code: 2, message: streamError.message }); // Error
      span.recordException(streamError);

      logger.error({ err: streamError }, 'AI workout generation stream failed');

      // Don't send error via SSE if headers already partially sent
      // The error will manifest as an incomplete SSE stream
      if (!res.writableEnded) {
        sse(res, { type: 'error', message: streamError.message || 'AI generation failed' });
      }
    } finally {
      span.end();
    }

    res.end();
  } catch (error: any) {
    // Handle known error types before headers are sent
    if (!res.headersSent) {
      const message = error.message || 'Unknown error';

      // Detect common error patterns from AI providers
      if (message.includes('timeout') || message.includes('timed out') || message.includes('ETIMEDOUT')) {
        return res.status(504).json({
          error: 'AI provider timed out. Please try again with a shorter prompt or different model.',
          retrySuggestion: true,
        });
      }
      if (message.includes('rate') || message.includes('429') || message.includes('quota')) {
        res.setHeader('Retry-After', '60');
        return res.status(429).json({
          error: 'AI provider rate limit reached. Please wait before retrying.',
          retryAfterSeconds: 60,
        });
      }
      if (message.includes('API key') || message.includes('auth') || message.includes('unauthorized') || message.includes('401')) {
        return res.status(502).json({
          error: 'AI provider authentication failed. Please check your API keys.',
          providerUnavailable: true,
        });
      }
      if (message.includes('invalid') || message.includes('API') || message.includes('key')) {
        return res.status(502).json({
          error: 'AI provider is currently unavailable. Please try again later.',
          providerUnavailable: true,
        });
      }

      next(error);
    } else {
      // Headers already set, end the stream gracefully
      logger.error({ err: error }, 'AI workout generation failed after headers sent');
      if (!res.writableEnded) {
        sse(res, { type: 'error', message: 'Generation failed unexpectedly' });
        res.end();
      }
    }
  }
});

router.post('/ai/generate-meal-plan', authMiddleware, requireRole('COACH', 'ADMIN'), validate({ body: generateMealPlanSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { prompt, profile: clientProfile, provider, model: explicitModel } = req.body;

    // Rate limiting
    const coachId = req.user!.uid;
    const rateCheck = checkAiRateLimit(coachId);
    if (!rateCheck.allowed) {
      res.setHeader('Retry-After', String(rateCheck.retryAfterSeconds));
      return res.status(429).json({
        error: 'Too many AI generation requests. Please wait before trying again.',
        retryAfterSeconds: rateCheck.retryAfterSeconds,
      });
    }

    logger.info({ prompt: prompt.slice(0, 100), provider }, 'AI meal plan generation requested');

    const aiConfig: AIModelConfig = {
      provider: provider ?? (process.env.AI_PROVIDER as AIModelConfig['provider']) ?? undefined,
      model: explicitModel ?? undefined,
    };

    const model = getAIModel(aiConfig);
    const profile = buildDefaultProfile(clientProfile);

    const { system, user } = buildMealPlanPrompts(profile, {
      userSuffix: `\n\nCoach's custom instructions: ${prompt}\n\nGenerate a comprehensive meal plan as structured markdown with meals, ingredients, macros, calories, prep instructions, and a grocery list.`,
    });

    // Set SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');

    const span = tracer.startSpan('ai.generate.meal-plan', {
      attributes: {
        'ai.provider': aiConfig.provider || 'default',
        'ai.model': explicitModel || 'default',
        'ai.prompt.length': prompt.length,
      },
    });

    const startTime = Date.now();
    let totalTokens = 0;

    try {
      sse(res, { type: 'start', model: explicitModel || 'default', provider: aiConfig.provider || 'default' });

      const result = streamText({
        model,
        system,
        prompt: user,
        temperature: 0.7,
      });

      for await (const textPart of result.textStream) {
        totalTokens++;
        sse(res, { type: 'token', content: textPart });
      }

      const finishReason = await result.finishReason;
      const usage = await result.usage;

      const durationMs = Date.now() - startTime;

      sse(res, {
        type: 'done',
        stats: {
          totalTokens,
          durationMs,
          finishReason,
          usage: usage ? { promptTokens: usage.promptTokens, completionTokens: usage.completionTokens } : undefined,
        },
      });

      span.setAttributes({
        'ai.tokens.total': totalTokens,
        'ai.duration_ms': durationMs,
        'ai.finish_reason': finishReason || 'unknown',
      });
      span.setStatus({ code: 0 });
    } catch (streamError: any) {
      span.setStatus({ code: 2, message: streamError.message });
      span.recordException(streamError);

      logger.error({ err: streamError }, 'AI meal plan generation stream failed');

      if (!res.writableEnded) {
        sse(res, { type: 'error', message: streamError.message || 'AI generation failed' });
      }
    } finally {
      span.end();
    }

    res.end();
  } catch (error: any) {
    if (!res.headersSent) {
      const message = error.message || 'Unknown error';

      if (message.includes('timeout') || message.includes('timed out') || message.includes('ETIMEDOUT')) {
        return res.status(504).json({
          error: 'AI provider timed out. Please try again with a shorter prompt or different model.',
          retrySuggestion: true,
        });
      }
      if (message.includes('rate') || message.includes('429') || message.includes('quota')) {
        res.setHeader('Retry-After', '60');
        return res.status(429).json({
          error: 'AI provider rate limit reached. Please wait before retrying.',
          retryAfterSeconds: 60,
        });
      }
      if (message.includes('API key') || message.includes('auth') || message.includes('unauthorized') || message.includes('401')) {
        return res.status(502).json({
          error: 'AI provider authentication failed. Please check your API keys.',
          providerUnavailable: true,
        });
      }
      if (message.includes('invalid') || message.includes('API') || message.includes('key')) {
        return res.status(502).json({
          error: 'AI provider is currently unavailable. Please try again later.',
          providerUnavailable: true,
        });
      }

      next(error);
    } else {
      logger.error({ err: error }, 'AI meal plan generation failed after headers sent');
      if (!res.writableEnded) {
        sse(res, { type: 'error', message: 'Generation failed unexpectedly' });
        res.end();
      }
    }
  }
});

export default router;
