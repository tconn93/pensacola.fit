/**
 * Habit Zod validation schemas.
 */
import { z } from 'zod';

export const createHabitSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(500).optional(),
  category: z.enum(['WATER', 'STEPS', 'SLEEP', 'MINDFULNESS', 'CUSTOM']),
  frequency: z.string().min(1).max(100), // e.g. "daily", "weekly", "0 8 * * *"
  targetValue: z.number().min(0),
  unit: z.string().min(1).max(50),
});

export const logHabitSchema = z.object({
  assignmentId: z.string(),
  date: z.string().datetime().optional(),
  value: z.number().min(0),
  isComplete: z.boolean().optional().default(true),
  notes: z.string().max(500).optional(),
});

export const assignHabitSchema = z.object({
  clientIds: z.array(z.string()).min(1),
});
