/**
 * Integration Zod validation schemas.
 */
import { z } from 'zod';

export const connectIntegrationSchema = z.object({
  accessToken: z.string().optional(),
  refreshToken: z.string().optional(),
  providerUserId: z.string().optional(),
  settings: z.record(z.unknown()).optional(),
});

const workoutEntrySchema = z.object({
  type: z.string(),
  durationMin: z.number().min(1),
  caloriesBurned: z.number().optional(),
  startTime: z.string().optional(),
  endTime: z.string().optional(),
});

export const syncDataSchema = z.object({
  steps: z.number().optional(),
  weightKg: z.number().optional(),
  activeEnergyBurnedKcal: z.number().optional(),
  heartRateAvg: z.number().optional(),
  sleepMinutes: z.number().optional(),
  workouts: z.array(workoutEntrySchema).optional(),
});

export const integrationDataQuerySchema = z.object({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});
