/**
 * Progress/Check-in Zod validation schemas.
 */
import { z } from 'zod';

export const logProgressSchema = z.object({
  date: z.string().datetime().optional(),
  weight: z.number().min(30).max(635).optional(),
  bodyFat: z.number().min(1).max(60).optional(),
  measurements: z.object({
    chest: z.number().optional(),
    waist: z.number().optional(),
    hips: z.number().optional(),
    arms: z.number().optional(),
    thighs: z.number().optional(),
    calves: z.number().optional(),
  }).optional(),
  notes: z.string().max(1000).optional(),
});

export const submitCheckInSchema = z.object({
  weekStart: z.string().datetime(),
  overallFeeling: z.number().int().min(1).max(10).optional(),
  energyLevel: z.number().int().min(1).max(10).optional(),
  sleepQuality: z.number().int().min(1).max(10).optional(),
  stressLevel: z.number().int().min(1).max(10).optional(),
  appetite: z.number().int().min(1).max(10).optional(),
  adherenceNotes: z.string().max(2000).optional(),
  wins: z.string().max(2000).optional(),
  struggles: z.string().max(2000).optional(),
});

export const generateReportSchema = z.object({
  clientId: z.string(),
  weekStart: z.string().datetime().optional(), // defaults to current Monday
  coachNotes: z.string().max(5000).optional(),
});

export const updateCheckinCadenceSchema = z.object({
  checkinCadenceDays: z.number().int().min(1).max(30),
});

export const checkinStatusQuerySchema = z.object({
  clientId: z.string().optional(), // for coach viewing specific client
});
