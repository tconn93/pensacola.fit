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
  mealCategory: z.enum(['breakfast', 'lunch', 'dinner', 'snack']).optional(),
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

// ─── RECIPES ──────────────────────────────────────

export const recipeCreateSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  ingredients: z.array(z.object({
    foodEntryId: z.string().optional(),
    name: z.string().min(1),
    quantity: z.number().min(0),
    unit: z.string(),
    calories: z.number().min(0).default(0),
    proteinG: z.number().min(0).default(0),
    carbsG: z.number().min(0).default(0),
    fatG: z.number().min(0).default(0),
    fiberG: z.number().min(0).default(0).optional(),
  })).min(1),
  servings: z.number().int().min(1).default(1),
  instructions: z.string().max(5000).optional(),
  isPublic: z.boolean().optional().default(false),
});

export const recipeImportSchema = z.object({
  url: z.string().url(),
});

// ─── COPY DAY ─────────────────────────────────────

export const copyDaySchema = z.object({
  fromDate: z.string().min(1),
  toDate: z.string().min(1),
});

// ─── FASTING ──────────────────────────────────────

export const fastingStartSchema = z.object({
  targetHours: z.number().min(4).max(72),
});

// ─── FOOD DATABASE ────────────────────────────────

export const foodDatabaseImportSchema = z.object({
  foods: z.array(z.object({
    name: z.string().min(1).max(300),
    brand: z.string().max(200).optional(),
    barcode: z.string().max(50).optional(),
    servingSize: z.number().min(0).optional(),
    servingUnit: z.string().max(50).optional(),
    calories: z.number().min(0).optional(),
    proteinG: z.number().min(0).optional(),
    carbsG: z.number().min(0).optional(),
    fatG: z.number().min(0).optional(),
    fiberG: z.number().min(0).optional(),
    sugarG: z.number().min(0).optional(),
    saturatedFatG: z.number().min(0).optional(),
    cholesterolMg: z.number().min(0).optional(),
    vitaminA_IU: z.number().min(0).optional(),
    vitaminC_mg: z.number().min(0).optional(),
    vitaminD_IU: z.number().min(0).optional(),
    calcium_mg: z.number().min(0).optional(),
    iron_mg: z.number().min(0).optional(),
    potassium_mg: z.number().min(0).optional(),
    sodium_mg: z.number().min(0).optional(),
    source: z.string().max(100).optional(),
  })).min(1).max(5000),
});
