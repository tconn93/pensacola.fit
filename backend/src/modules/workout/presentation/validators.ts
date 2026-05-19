/**
 * Workout Zod validation schemas.
 */
import { z } from 'zod';

export const createPlanSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  exercises: z.array(z.object({
    name: z.string(),
    sets: z.number().int().min(1).max(20),
    reps: z.string(),
    restSeconds: z.number().int().min(0).max(600).optional().default(60),
    videoUrl: z.string().url().optional(),
    exerciseId: z.string().optional(),
  })).min(1),
  schedule: z.object({
    durationWeeks: z.number().int().min(1).max(52),
    days: z.array(z.object({
      dayOfWeek: z.number().int().min(0).max(6),
      workouts: z.array(z.string()),
    })),
    phases: z.array(z.object({
      name: z.string().min(1).max(100),
      weekStart: z.number().int().min(1).max(52),
      weekEnd: z.number().int().min(1).max(52),
      focus: z.string().min(1).max(500),
      deload: z.boolean(),
    })).optional(),
  }),
  isTemplate: z.boolean().optional().default(false),
});

export const updatePlanSchema = createPlanSchema.partial();

export const assignPlanSchema = z.object({
  clientIds: z.array(z.string()).min(1),
});

export const logSessionSchema = z.object({
  planId: z.string(),
  date: z.string().datetime().optional(),
  completedExercises: z.array(z.object({
    exerciseIndex: z.number().int().min(0),
    setsCompleted: z.array(z.object({
      repsAchieved: z.number().int().min(0),
      weightKg: z.number().min(0).optional(),
    })),
  })),
  duration: z.number().int().min(1).max(600).optional(),
  notes: z.string().max(2000).optional(),
  rpe: z.number().int().min(1).max(10).optional(),
});

export const sessionQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  planId: z.string().optional(),
});

export const templateQuerySchema = z.object({
  category: z.string().optional(),
  difficulty: z.string().optional(),
  tags: z.string().optional(),
  search: z.string().optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

export const assignTemplateSchema = z.object({
  clientIds: z.array(z.string()).min(1),
});
