/**
 * Vercel AI SDK adapter for PlanGeneratorPort (ADR-011).
 *
 * Replaces the direct OpenAI adapter. Uses generateObject for type-safe
 * structured JSON output with Zod schemas. Supports OpenAI, Anthropic, and Google
 * providers via the ai-provider factory.
 *
 * The adapter accepts an AIModelConfig at construction time (global default)
 * and can also accept per-request overrides via GenerateInput.aiConfig.
 *
 * Observability: OTEL spans (Phase 3).
 * Cost: gpt-4o-mini ~$0.15/1M tokens; Claude/Gemini comparable.
 */
import { generateObject } from 'ai';
import { z } from 'zod';
import crypto from 'node:crypto';
import { getAIModel } from '../../../../infrastructure/ai-provider.js';
import type { AIModelConfig } from '../../../../infrastructure/ai-provider.js';
import type { PlanGeneratorPort, GenerateInput } from '../../domain/ports/PlanGeneratorPort.js';
import type { WorkoutPlan } from '../../domain/entities/WorkoutPlan.js';
import { buildWorkoutPrompts } from '../../../../infrastructure/prompts/workout-generation.js';

/** Zod schema the AI must conform to for workout plan generation. */
const AIWorkoutPlanSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  exercises: z.array(
    z.object({
      name: z.string().min(1),
      sets: z.number().int().positive(),
      reps: z.string().min(1),
      restSeconds: z.number().int().nonnegative(),
      videoUrl: z.string().url().optional(),
      notes: z.string().optional(),
    }),
  ).min(1),
  schedule: z.object({
    durationWeeks: z.number().int().positive(),
    days: z.array(
      z.object({
        dayOfWeek: z.number().int().min(0).max(6),
        workouts: z.array(z.string().min(1)).min(1),
      }),
    ).min(1),
  }),
});

export class AIPlanGeneratorAdapter implements PlanGeneratorPort {
  /** Global default config. Per-request overrides via GenerateInput.aiConfig take precedence. */
  constructor(private readonly defaultConfig: AIModelConfig) {}

  async generate(input: GenerateInput): Promise<WorkoutPlan> {
    const config = input.aiConfig ?? this.defaultConfig;
    const model = getAIModel(config);
    const { system, user } = buildWorkoutPrompts(input.profile);

    try {
      const { object: planJson } = await generateObject({
        model,
        schema: AIWorkoutPlanSchema,
        system,
        prompt: user,
        temperature: 0.5,
      });

      const plan: WorkoutPlan = {
        id: crypto.randomUUID(),
        userId: input.userId,
        name: planJson.name,
        description: planJson.description,
        exercises: planJson.exercises,
        schedule: planJson.schedule,
        status: 'DRAFT',
      };

      return plan;
    } catch (error) {
      // Surface a clear error for upstream handling (saga will retry or fail)
      const message = error instanceof Error ? error.message : 'Unknown AI generation error';
      throw new Error(`AI workout plan generation failed: ${message}`, { cause: error });
    }
  }
}
