/**
 * Exercise Zod validation schemas.
 */
import { z } from 'zod';

export const createExerciseSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  muscleGroups: z.array(z.string()).min(1),
  equipment: z.array(z.string()).min(1),
  videoUrl: z.string().url().optional().nullable(),
  instructions: z.array(z.string()).optional().default([]),
  difficulty: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']).optional().default('BEGINNER'),
});

export const updateExerciseSchema = createExerciseSchema.partial();

export const searchExercisesSchema = z.object({
  query: z.string().optional(),
  muscleGroups: z.string().optional(), // comma-separated
  difficulty: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']).optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});
