/**
 * Nutrition Zod validation schemas.
 */
import { z } from 'zod';

export const foodEntrySchema = z.object({
  foodName: z.string().min(1).max(200),
  date: z.string().datetime().optional(),
  mealType: z.enum(['breakfast', 'lunch', 'dinner', 'snack']).optional(),
  barcode: z.string().optional(),
  brandName: z.string().max(200).optional(),
  servingQty: z.number().min(0).optional(),
  servingUnit: z.string().max(50).optional(),
  calories: z.number().min(0).optional(),
  macros: z.object({
    proteinG: z.number().min(0),
    carbsG: z.number().min(0),
    fatG: z.number().min(0),
    fiberG: z.number().min(0).optional(),
    sugarG: z.number().min(0).optional(),
  }).optional(),
  notes: z.string().max(1000).optional(),
});

export const foodEntryQuerySchema = z.object({
  date: z.string().optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
});

export const mealPlanCreateSchema = z.object({
  name: z.string().min(1).max(200),
  meals: z.array(z.object({
    name: z.string(),
    ingredients: z.array(z.string()),
    calories: z.number().min(0),
    macros: z.object({ proteinG: z.number().min(0), carbsG: z.number().min(0), fatG: z.number().min(0) }),
    instructions: z.string().optional(),
  })),
  schedule: z.object({
    durationDays: z.number().int().min(1),
    dailyMeals: z.array(z.object({ day: z.number().int().min(1), meals: z.array(z.string()) })),
  }),
  isTemplate: z.boolean().optional().default(false),
});

export const groceryItemUpdateSchema = z.object({
  purchased: z.boolean(),
});
