/**
 * AI Builder Zod validation schemas.
 */
import { z } from 'zod';

export const aiProviderSchema = z.enum(['openai', 'anthropic', 'google']).optional();

export const generateWorkoutSchema = z.object({
  prompt: z.string().min(1).max(2000),
  clientId: z.string().optional(), // coach generating for specific client
  profile: z.object({
    name: z.string().optional(),
    age: z.number().int().positive().optional(),
    weightKg: z.number().positive().optional(),
    heightCm: z.number().positive().optional(),
    goals: z.array(z.string()).optional(),
    fitnessLevel: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  }).optional(),
  provider: aiProviderSchema,
  model: z.string().max(100).optional(),
});

export const generateMealPlanSchema = z.object({
  prompt: z.string().min(1).max(2000),
  clientId: z.string().optional(),
  profile: z.object({
    name: z.string().optional(),
    age: z.number().int().positive().optional(),
    weightKg: z.number().positive().optional(),
    heightCm: z.number().positive().optional(),
    goals: z.array(z.string()).optional(),
    fitnessLevel: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
    dietaryPreferences: z.array(z.string()).optional(),
  }).optional(),
  provider: aiProviderSchema,
  model: z.string().max(100).optional(),
});

export const savePromptTemplateSchema = z.object({
  name: z.string().min(1).max(200),
  prompt: z.string().min(1).max(5000),
  category: z.enum(['workout', 'meal-plan', 'general']).optional().default('general'),
});

export const aiHistoryQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  category: z.enum(['workout', 'meal-plan']).optional(),
});
