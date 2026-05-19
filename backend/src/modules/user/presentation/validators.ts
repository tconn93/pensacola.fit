/**
 * User/Auth Zod validation schemas.
 */
import { z } from 'zod';

export const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(['COACH', 'CLIENT', 'ADMIN']).optional().default('CLIENT'),
  name: z.string().min(1).max(100).optional(),
});

export const verifySchema = z.object({
  idToken: z.string(),
});

export const onboardInputSchema = z.object({
  profile: z.object({
    name: z.string().min(1).max(100),
    age: z.number().int().min(13).max(120),
    weightKg: z.number().min(30).max(635),
    heightCm: z.number().min(100).max(250),
    goals: z.array(z.string().min(1).max(50)).min(1).max(10),
    fitnessLevel: z.enum(['beginner', 'intermediate', 'advanced']),
    preferences: z.record(z.unknown()).optional().default({}),
  }),
});

export const updateProfileSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  age: z.number().int().min(13).max(120).optional(),
  weightKg: z.number().min(30).max(635).optional(),
  heightCm: z.number().min(100).max(250).optional(),
  goals: z.array(z.string().min(1).max(50)).min(1).max(10).optional(),
  fitnessLevel: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  preferences: z.record(z.unknown()).optional(),
});

export const assignClientSchema = z.object({
  clientEmail: z.string().email(),
  status: z.enum(['active', 'pending', 'archived']).optional().default('active'),
  notes: z.string().max(500).optional(),
});
