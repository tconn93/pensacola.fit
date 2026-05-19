/**
 * Challenge Zod validation schemas.
 */
import { z } from 'zod';

export const createChallengeSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  type: z.enum(['LEADERBOARD', 'THRESHOLD']),
  metric: z.string().min(1).max(100),
  targetValue: z.number().min(0).optional(),
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
  rules: z.record(z.unknown()).optional(),
  isPublic: z.boolean().optional().default(true),
});

export const submitEntrySchema = z.object({
  date: z.string().datetime().optional(),
  value: z.number(),
  proof: z.string().url().optional(),
  notes: z.string().max(500).optional(),
});
