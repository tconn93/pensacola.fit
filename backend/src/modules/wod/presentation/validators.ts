/**
 * WOD (Workout of the Day) Zod validation schemas.
 */
import { z } from 'zod';

const exerciseSchema = z.object({
  name: z.string().min(1).max(200),
  sets: z.number().int().min(1).optional(),
  reps: z.number().int().min(1).optional(),
  rest: z.number().int().min(0).optional(),
  videoUrl: z.string().url().optional(),
  exerciseId: z.string().optional(),
  notes: z.string().max(500).optional(),
});

export const createWodSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  exercises: z.array(exerciseSchema).min(1),
  difficulty: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']),
  date: z.string().optional(), // defaults to today if not provided
});

export const wodHistoryQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).optional().default(10),
});
