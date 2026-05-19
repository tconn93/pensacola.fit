/**
 * Nutrition routes.
 * GET    /api/nutrition/plans              — user's meal plans (existing)
 * POST   /api/nutrition/plans              — create meal plan
 * GET    /api/nutrition/plans/:id          — plan detail
 * POST   /api/nutrition/food-entries       — log food entry
 * GET    /api/nutrition/food-entries       — daily log with macros
 * POST   /api/nutrition/food-entries/photo — upload meal photo
 * POST   /api/nutrition/food-entries/copy-day — copy meals between days
 * GET    /api/nutrition/food-entries/recent   — frequently eaten foods
 * GET    /api/nutrition/food-entries/frequent — all-time frequent foods
 * POST   /api/nutrition/recipes            — create recipe
 * GET    /api/nutrition/recipes            — user's recipes + coach public
 * GET    /api/nutrition/recipes/:id        — recipe detail
 * POST   /api/nutrition/recipes/:id/log    — log a serving
 * DELETE /api/nutrition/recipes/:id        — delete recipe
 * POST   /api/nutrition/recipes/import     — import recipe from URL
 * POST   /api/nutrition/fasting/start      — start fasting session
 * POST   /api/nutrition/fasting/stop       — stop active fast
 * GET    /api/nutrition/fasting/current    — active fasting session
 * GET    /api/nutrition/fasting/history    — past fasting sessions
 * POST   /api/nutrition/food-database/import — bulk food import (ADMIN)
 * GET    /api/nutrition/food-database/stats  — food database stats
 * GET    /api/nutrition/grocery-list       — current grocery list
 * POST   /api/nutrition/grocery-list/generate — AI generate
 * PATCH  /api/nutrition/grocery-list/:itemId — mark purchased
 * POST   /api/nutrition/grocery-list/export  — export text
 * GET    /api/nutrition/prep-guide/today   — today's prep tasks
 * POST   /api/nutrition/prep-guide/generate — AI generate morning prep guide
 * PATCH  /api/nutrition/prep-guide/:taskId/complete — mark done
 */
import { Router } from 'express';
import type { Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import type { Prisma } from '@prisma/client';
import { authMiddleware, type AuthRequest } from '../../../infrastructure/middleware/auth.js';
import { validate } from '../../../infrastructure/middleware/validate.js';
import { uploadPhoto } from '../../../infrastructure/middleware/upload.js';
import { auditLog } from '../../../infrastructure/middleware/audit.js';
import {
  foodEntrySchema,
  foodEntryQuerySchema,
  mealPlanCreateSchema,
  groceryItemUpdateSchema,
  recipeCreateSchema,
  recipeImportSchema,
  copyDaySchema,
  fastingStartSchema,
  foodDatabaseImportSchema,
} from './validators.js';
import { PrismaNutritionAdapter } from '../infrastructure/adapters/PrismaNutritionAdapter.js';
import { AINutritionPlanGeneratorAdapter } from '../infrastructure/adapters/AINutritionPlanGeneratorAdapter.js';
import { type AIModelConfig } from '../../../infrastructure/ai-provider.js';
import { redis } from '../../../infrastructure/redis/RedisConnection.js';
import { searchFoods, getFoodByBarcode } from '../../../infrastructure/food-search.js';
import admin from 'firebase-admin';
import pino from 'pino';

const logger = pino({ level: process.env.LOG_LEVEL || 'info', name: 'nutrition-routes' });

const router = Router();
const prisma = new PrismaClient();
const nutritionRepo = new PrismaNutritionAdapter(prisma);

const aiConfig: AIModelConfig = {
  provider: (process.env.AI_PROVIDER as AIModelConfig['provider']) ?? undefined,
};

// ─── MEAL PLANS ────────────────────────────────

router.get('/nutrition/plans', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true, role: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    // Clients only see published plans; coaches see all statuses
    const where: any = { userId: user.id };
    if (user.role === 'CLIENT') {
      where.status = 'PUBLISHED';
    }
    const plans = await prisma.mealPlan.findMany({ where, orderBy: { generatedAt: 'desc' } });
    res.json(plans);
  } catch (error) {
    next(error);
  }
});

router.post('/nutrition/plans', authMiddleware, validate({ body: mealPlanCreateSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true, role: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const plan = await prisma.mealPlan.create({
      data: {
        userId: user.id,
        name: req.body.name,
        meals: req.body.meals as Prisma.InputJsonValue[],
        groceryList: {} as Prisma.InputJsonValue,
        schedule: req.body.schedule as Prisma.InputJsonValue,
        isTemplate: user.role === 'COACH' ? req.body.isTemplate : false,
        coachId: user.role === 'COACH' ? user.id : undefined,
      },
    });
    await redis.del(`cache:nutrition:${user.id}`);
    res.status(201).json(plan);
  } catch (error) {
    next(error);
  }
});

router.get('/nutrition/plans/:id', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const plan = await nutritionRepo.findById(req.params.id);
    if (!plan) return res.status(404).json({ error: 'Meal plan not found' });
    res.json(plan);
  } catch (error) {
    next(error);
  }
});

// ─── FOOD ENTRIES ──────────────────────────────

router.post('/nutrition/food-entries', authMiddleware, validate({ body: foodEntrySchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const entry = await prisma.foodEntry.create({
      data: {
        userId: user.id,
        date: req.body.date ? new Date(req.body.date) : new Date(),
        ...req.body,
      },
    });

    // Upsert daily nutrition log
    const entryDate = entry.date.toISOString().slice(0, 10);
    const dayStart = new Date(entryDate);
    await prisma.dailyNutritionLog.upsert({
      where: { userId_date: { userId: user.id, date: dayStart } },
      update: {},
      create: {
        userId: user.id,
        date: dayStart,
      },
    });

    res.status(201).json(entry);
  } catch (error) {
    next(error);
  }
});

router.get('/nutrition/food-entries', authMiddleware, auditLog('READ_FOOD_ENTRIES', 'FoodEntry'), validate({ query: foodEntryQuerySchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const { date, mealCategory, cursor, limit } = req.query as any;

    const where: any = { userId: user.id };
    if (date) {
      const d = new Date(date);
      where.date = {
        gte: new Date(d.toISOString().slice(0, 10)),
        lt: new Date(new Date(d.toISOString().slice(0, 10)).getTime() + 86400000),
      };
    }
    if (mealCategory) {
      where.mealType = mealCategory;
    }

    const entries = await prisma.foodEntry.findMany({
      where,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      take: limit,
      orderBy: { date: 'desc' },
    });

    // Aggregate daily macros and micronutrients
    if (date) {
      const dayStart = new Date(new Date(date).toISOString().slice(0, 10));
      const dailyLog = await prisma.dailyNutritionLog.findUnique({
        where: { userId_date: { userId: user.id, date: dayStart } },
      });

      const totals = entries.reduce((acc, e) => {
        if (e.calories) acc.calories += e.calories;
        if (e.macros) {
          const m = e.macros as any;
          acc.macros.proteinG += m.proteinG || 0;
          acc.macros.carbsG += m.carbsG || 0;
          acc.macros.fatG += m.fatG || 0;
          acc.macros.fiberG += m.fiberG || 0;
          acc.macros.sugarG += m.sugarG || 0;
        }
        acc.fiber_g += e.fiber_g || 0;
        acc.sugar_g += e.sugar_g || 0;
        acc.sodium_mg += e.sodium_mg || 0;
        return acc;
      }, { calories: 0, macros: { proteinG: 0, carbsG: 0, fatG: 0, fiberG: 0, sugarG: 0 }, fiber_g: 0, sugar_g: 0, sodium_mg: 0 });

      return res.json({ data: entries, dailyLog, totals, nextCursor: entries.length === limit ? entries[entries.length - 1].id : null });
    }

    const nextCursor = entries.length === limit ? entries[entries.length - 1].id : null;
    res.json({ data: entries, nextCursor });
  } catch (error) {
    next(error);
  }
});

router.post('/nutrition/food-entries/photo', authMiddleware, (req: AuthRequest, res: Response, next: NextFunction) => {
  uploadPhoto(req, res, async (err) => {
    if (err) return res.status(400).json({ error: err.message });
    try {
      if (!req.file) return res.status(400).json({ error: 'No photo uploaded' });
      if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
      const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
      if (!user) return res.status(404).json({ error: 'User not found' });

      // Upload to Firebase Storage
      const bucket = admin.storage().bucket();
      const fileName = `food-photos/${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
      const file = bucket.file(fileName);

      await file.save(req.file.buffer, {
        metadata: {
          contentType: req.file.mimetype,
        },
        public: true,
      });

      // Get the public URL
      const photoUrl = `https://storage.googleapis.com/${bucket.name}/${fileName}`;
      logger.info({ userId: user.id, photoUrl }, 'Meal photo uploaded');

      const entry = await prisma.foodEntry.create({
        data: {
          userId: user.id,
          date: new Date(),
          photoUrl,
          foodName: 'Analyzing...',
        },
      });

      res.status(202).json({
        message: 'Photo uploaded. AI analysis queued.',
        photoUrl,
        entryId: entry.id,
      });
    } catch (error) {
      logger.error({ err: error }, 'Photo upload failed');
      next(error);
    }
  });
});

// ─── COPY DAY ────────────────────────────────────

router.post('/nutrition/food-entries/copy-day', authMiddleware, validate({ body: copyDaySchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const fromDate = new Date(req.body.fromDate);
    const toDate = new Date(req.body.toDate);

    const fromStart = new Date(fromDate.toISOString().slice(0, 10));
    const fromEnd = new Date(fromStart.getTime() + 86400000);

    const entries = await prisma.foodEntry.findMany({
      where: {
        userId: user.id,
        date: { gte: fromStart, lt: fromEnd },
      },
    });

    if (entries.length === 0) {
      return res.status(404).json({ error: 'No food entries found on source date' });
    }

    const newEntries = await Promise.all(
      entries.map((entry) =>
        prisma.foodEntry.create({
          data: {
            userId: user.id,
            date: new Date(toDate.toISOString().slice(0, 10)),
            mealTime: entry.mealTime,
            mealType: entry.mealType,
            foodName: entry.foodName,
            brandName: entry.brandName,
            barcode: entry.barcode,
            servingQty: entry.servingQty,
            servingUnit: entry.servingUnit,
            calories: entry.calories,
            macros: (entry.macros ?? undefined) as Prisma.InputJsonValue | undefined,
            notes: entry.notes ? `Copied from ${fromDate.toISOString().slice(0, 10)}: ${entry.notes}` : `Copied from ${fromDate.toISOString().slice(0, 10)}`,
          },
        })
      )
    );

    res.status(201).json({ copied: newEntries.length, entries: newEntries });
  } catch (error) {
    next(error);
  }
});

// ─── RECENT / FREQUENT FOODS ────────────────────

router.get('/nutrition/food-entries/recent', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    // Aggregate by foodName + brandName for dedup
    const entries = await prisma.foodEntry.findMany({
      where: {
        userId: user.id,
        date: { gte: thirtyDaysAgo },
      },
      orderBy: { date: 'desc' },
      take: 500, // fetch enough to aggregate
    });

    const foodMap = new Map<string, { foodName: string; brandName?: string; count: number; lastLogged: Date; calories?: number; macros?: any }>();
    for (const entry of entries) {
      const key = `${entry.foodName}|${entry.brandName || ''}`;
      const existing = foodMap.get(key);
      if (existing) {
        existing.count++;
        if (entry.date > existing.lastLogged) existing.lastLogged = entry.date;
      } else {
        foodMap.set(key, {
          foodName: entry.foodName,
          brandName: entry.brandName || undefined,
          count: 1,
          lastLogged: entry.date,
          calories: entry.calories || undefined,
          macros: entry.macros || undefined,
        });
      }
    }

    const foods = Array.from(foodMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 20);

    res.json(foods);
  } catch (error) {
    next(error);
  }
});

router.get('/nutrition/food-entries/frequent', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    // Aggregate all-time by food name
    const entries = await prisma.foodEntry.findMany({
      where: { userId: user.id },
      orderBy: { date: 'desc' },
      take: 1000, // fetch a large enough sample
    });

    const foodMap = new Map<string, { foodName: string; brandName?: string; count: number; lastLogged: Date; calories?: number; macros?: any }>();
    for (const entry of entries) {
      const key = `${entry.foodName}|${entry.brandName || ''}`;
      const existing = foodMap.get(key);
      if (existing) {
        existing.count++;
        if (entry.date > existing.lastLogged) existing.lastLogged = entry.date;
      } else {
        foodMap.set(key, {
          foodName: entry.foodName,
          brandName: entry.brandName || undefined,
          count: 1,
          lastLogged: entry.date,
          calories: entry.calories || undefined,
          macros: entry.macros || undefined,
        });
      }
    }

    const foods = Array.from(foodMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 20);

    res.json(foods);
  } catch (error) {
    next(error);
  }
});

// ─── RECIPES ─────────────────────────────────────

// Recipe import from URL (must be before /:id routes)
router.post('/nutrition/recipes/import', authMiddleware, validate({ body: recipeImportSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { url } = req.body;

    const response = await fetch(url, {
      headers: {
        'User-Agent': 'PensacolaFit/1.0 (recipe-import)',
        'Accept': 'text/html',
      },
    });

    if (!response.ok) {
      return res.status(400).json({ error: `Failed to fetch URL: ${response.status}` });
    }

    const html = await response.text();

    // Try JSON-LD structured data first
    const ldJsonMatch = html.match(/<script\s+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/i);
    let recipeName = '';
    let recipeIngredients: string[] = [];
    let recipeInstructions = '';
    let recipeServings: number | undefined;
    let imageUrl: string | undefined;

    if (ldJsonMatch) {
      try {
        const ldJson = JSON.parse(ldJsonMatch[1]);
        // JSON-LD can be a single object or an array of @graph items
        const items = Array.isArray(ldJson) ? ldJson : (ldJson['@graph'] || [ldJson]);
        const recipe = items.find((item: any) => item['@type'] === 'Recipe');
        if (recipe) {
          recipeName = recipe.name || '';
          recipeIngredients = Array.isArray(recipe.recipeIngredient) ? recipe.recipeIngredient : [];
          if (typeof recipe.recipeInstructions === 'string') {
            recipeInstructions = recipe.recipeInstructions;
          } else if (Array.isArray(recipe.recipeInstructions)) {
            recipeInstructions = recipe.recipeInstructions
              .map((step: any) => (typeof step === 'string' ? step : step.text || ''))
              .join('\n');
          }
          recipeServings = recipe.recipeYield ? parseInt(String(recipe.recipeYield), 10) || undefined : undefined;
          imageUrl = recipe.image?.[0] || recipe.image || undefined;
        }
      } catch {
        // JSON parse failed, fall through to meta tags
      }
    }

    // Fall back to meta tags
    if (!recipeName) {
      const ogTitle = html.match(/<meta\s+property=["']og:title["']\s+content=["']([^"']*)["']/i);
      if (ogTitle) recipeName = ogTitle[1];
    }

    if (!imageUrl) {
      const ogImage = html.match(/<meta\s+property=["']og:image["']\s+content=["']([^"']*)["']/i);
      if (ogImage) imageUrl = ogImage[1];
    }

    // If no structured recipe data, try to extract ingredients from common HTML patterns
    if (recipeIngredients.length === 0) {
      const ingredientMatches = html.match(/class=["'][^"']*ingredient[^"']*["'][^>]*>([^<]+)/gi);
      if (ingredientMatches) {
        recipeIngredients = ingredientMatches.map((match) => {
          const textMatch = match.match(/>([^<]+)</);
          return textMatch ? textMatch[1].trim() : '';
        }).filter(Boolean);
      }
    }

    res.json({
      name: recipeName || 'Unknown Recipe',
      ingredients: recipeIngredients,
      instructions: recipeInstructions || undefined,
      servings: recipeServings || 4,
      imageUrl,
    });
  } catch (error) {
    next(error);
  }
});

router.post('/nutrition/recipes', authMiddleware, validate({ body: recipeCreateSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true, role: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    // Auto-calculate total macros from ingredients
    const ingredients = req.body.ingredients as Array<{
      foodEntryId?: string;
      name: string;
      quantity: number;
      unit: string;
      calories: number;
      proteinG: number;
      carbsG: number;
      fatG: number;
      fiberG?: number;
    }>;

    const totalCalories = Math.round(ingredients.reduce((sum, i) => sum + (i.calories || 0), 0));
    const totalProteinG = Math.round(ingredients.reduce((sum, i) => sum + (i.proteinG || 0), 0) * 10) / 10;
    const totalCarbsG = Math.round(ingredients.reduce((sum, i) => sum + (i.carbsG || 0), 0) * 10) / 10;
    const totalFatG = Math.round(ingredients.reduce((sum, i) => sum + (i.fatG || 0), 0) * 10) / 10;

    const recipe = await prisma.recipe.create({
      data: {
        userId: user.id,
        name: req.body.name,
        description: req.body.description,
        ingredients: ingredients as unknown as Prisma.InputJsonValue[],
        servings: req.body.servings,
        totalCalories,
        totalProteinG,
        totalCarbsG,
        totalFatG,
        instructions: req.body.instructions,
        isPublic: req.body.isPublic ?? false,
        coachId: user.role === 'COACH' ? user.id : undefined,
      },
    });

    // Calculate per-serving macros for the response
    const perServing = {
      calories: Math.round(totalCalories / recipe.servings),
      proteinG: Math.round((totalProteinG / recipe.servings) * 10) / 10,
      carbsG: Math.round((totalCarbsG / recipe.servings) * 10) / 10,
      fatG: Math.round((totalFatG / recipe.servings) * 10) / 10,
    };

    res.status(201).json({ ...recipe, perServing });
  } catch (error) {
    next(error);
  }
});

router.get('/nutrition/recipes', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true, coachId: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    // User's own recipes + public recipes from their coach
    const where: any = {
      OR: [
        { userId: user.id },
      ],
    };
    if (user.coachId) {
      where.OR.push({ coachId: user.coachId, isPublic: true });
    }

    const recipes = await prisma.recipe.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
    });

    // Add per-serving macros to each recipe
    const withPerServing = recipes.map((r) => ({
      ...r,
      perServing: {
        calories: Math.round(r.totalCalories / r.servings),
        proteinG: Math.round((r.totalProteinG / r.servings) * 10) / 10,
        carbsG: Math.round((r.totalCarbsG / r.servings) * 10) / 10,
        fatG: Math.round((r.totalFatG / r.servings) * 10) / 10,
      },
    }));

    res.json(withPerServing);
  } catch (error) {
    next(error);
  }
});

router.get('/nutrition/recipes/:id', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const recipe = await prisma.recipe.findUnique({
      where: { id: req.params.id },
      include: { user: { select: { id: true, profile: true } } },
    });
    if (!recipe) return res.status(404).json({ error: 'Recipe not found' });

    const perServing = {
      calories: Math.round(recipe.totalCalories / recipe.servings),
      proteinG: Math.round((recipe.totalProteinG / recipe.servings) * 10) / 10,
      carbsG: Math.round((recipe.totalCarbsG / recipe.servings) * 10) / 10,
      fatG: Math.round((recipe.totalFatG / recipe.servings) * 10) / 10,
    };

    res.json({ ...recipe, perServing });
  } catch (error) {
    next(error);
  }
});

router.post('/nutrition/recipes/:id/log', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const recipe = await prisma.recipe.findUnique({ where: { id: req.params.id } });
    if (!recipe) return res.status(404).json({ error: 'Recipe not found' });

    const perServingCals = Math.round(recipe.totalCalories / recipe.servings);
    const perServingProtein = Math.round((recipe.totalProteinG / recipe.servings) * 10) / 10;
    const perServingCarbs = Math.round((recipe.totalCarbsG / recipe.servings) * 10) / 10;
    const perServingFat = Math.round((recipe.totalFatG / recipe.servings) * 10) / 10;

    const entry = await prisma.foodEntry.create({
      data: {
        userId: user.id,
        date: new Date(),
        mealTime: new Date(),
        foodName: `1 serving of ${recipe.name}`,
        calories: perServingCals,
        macros: {
          proteinG: perServingProtein,
          carbsG: perServingCarbs,
          fatG: perServingFat,
        },
        servingQty: 1,
        servingUnit: 'serving',
        notes: `From recipe: ${recipe.name}`,
      },
    });

    // Upsert daily nutrition log
    const entryDate = entry.date.toISOString().slice(0, 10);
    const dayStart = new Date(entryDate);
    await prisma.dailyNutritionLog.upsert({
      where: { userId_date: { userId: user.id, date: dayStart } },
      update: {},
      create: { userId: user.id, date: dayStart },
    });

    res.status(201).json(entry);
  } catch (error) {
    next(error);
  }
});

router.delete('/nutrition/recipes/:id', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const recipe = await prisma.recipe.findUnique({ where: { id: req.params.id } });
    if (!recipe) return res.status(404).json({ error: 'Recipe not found' });
    if (recipe.userId !== user.id) return res.status(403).json({ error: 'You can only delete your own recipes' });

    await prisma.recipe.delete({ where: { id: req.params.id } });
    res.json({ message: 'Recipe deleted' });
  } catch (error) {
    next(error);
  }
});

// ─── FASTING ─────────────────────────────────────

router.post('/nutrition/fasting/start', authMiddleware, validate({ body: fastingStartSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    // End any active fasting session
    await prisma.fastingSession.updateMany({
      where: { userId: user.id, isActive: true },
      data: { isActive: false, endTime: new Date() },
    });

    // Start new session
    const session = await prisma.fastingSession.create({
      data: {
        userId: user.id,
        startTime: new Date(),
        targetHours: req.body.targetHours,
        isActive: true,
      },
    });

    res.status(201).json(session);
  } catch (error) {
    next(error);
  }
});

router.post('/nutrition/fasting/stop', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const active = await prisma.fastingSession.findFirst({
      where: { userId: user.id, isActive: true },
    });

    if (!active) {
      return res.status(404).json({ error: 'No active fasting session' });
    }

    const session = await prisma.fastingSession.update({
      where: { id: active.id },
      data: { isActive: false, endTime: new Date() },
    });

    res.json(session);
  } catch (error) {
    next(error);
  }
});

router.get('/nutrition/fasting/current', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const active = await prisma.fastingSession.findFirst({
      where: { userId: user.id, isActive: true },
    });

    if (!active) {
      return res.json({ active: false });
    }

    const now = new Date();
    const elapsedHours = (now.getTime() - active.startTime.getTime()) / 3600000;
    const remainingHours = Math.max(0, active.targetHours - elapsedHours);
    const endTime = new Date(active.startTime.getTime() + active.targetHours * 3600000);

    res.json({
      active: true,
      session: active,
      elapsedHours: Math.round(elapsedHours * 10) / 10,
      remainingHours: Math.round(remainingHours * 10) / 10,
      targetHours: active.targetHours,
      endTime,
      percentComplete: Math.min(100, Math.round((elapsedHours / active.targetHours) * 100)),
    });
  } catch (error) {
    next(error);
  }
});

router.get('/nutrition/fasting/history', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const sessions = await prisma.fastingSession.findMany({
      where: { userId: user.id },
      orderBy: { startTime: 'desc' },
      take: 50,
    });

    // Calculate stats
    const completed = sessions.filter((s) => s.endTime);
    const totalFasts = completed.length;
    const averageHours = totalFasts > 0
      ? completed.reduce((sum, s) => sum + ((s.endTime!.getTime() - s.startTime.getTime()) / 3600000), 0) / totalFasts
      : 0;

    // Longest streak of consecutive days with a fast
    let longestStreak = 0;
    let currentStreak = 0;
    let prevDate: string | null = null;
    const sortedByDate = [...sessions].sort((a, b) => a.startTime.getTime() - b.startTime.getTime());
    for (const s of sortedByDate) {
      const day = s.startTime.toISOString().slice(0, 10);
      if (!prevDate) {
        currentStreak = 1;
      } else {
        const prevDay = new Date(prevDate);
        const currDay = new Date(day);
        const diffDays = (currDay.getTime() - prevDay.getTime()) / 86400000;
        if (diffDays === 1) {
          currentStreak++;
        } else if (diffDays > 1) {
          currentStreak = 1;
        }
      }
      if (currentStreak > longestStreak) longestStreak = currentStreak;
      prevDate = day;
    }

    res.json({
      sessions,
      stats: {
        totalFasts,
        averageHours: Math.round(averageHours * 10) / 10,
        longestStreak,
      },
    });
  } catch (error) {
    next(error);
  }
});

// ─── FOOD DATABASE (ADMIN) ──────────────────────

router.post('/nutrition/food-database/import', authMiddleware, validate({ body: foodDatabaseImportSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true, role: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (user.role !== 'ADMIN') return res.status(403).json({ error: 'Admin access required' });

    const { foods } = req.body as { foods: Array<{
      name: string; brand?: string; barcode?: string; servingSize?: number; servingUnit?: string;
      calories?: number; proteinG?: number; carbsG?: number; fatG?: number;
      fiberG?: number; sugarG?: number; saturatedFatG?: number; cholesterolMg?: number;
      vitaminA_IU?: number; vitaminC_mg?: number; vitaminD_IU?: number;
      calcium_mg?: number; iron_mg?: number; potassium_mg?: number; sodium_mg?: number;
      source?: string;
    }> };

    let upserted = 0;
    let inserted = 0;

    // Process in chunks of 500
    const CHUNK_SIZE = 500;
    for (let i = 0; i < foods.length; i += CHUNK_SIZE) {
      const chunk = foods.slice(i, i + CHUNK_SIZE);
      await Promise.allSettled(
        chunk.map(async (food) => {
          if (food.barcode) {
            // Upsert by barcode
            const existing = await prisma.foodItem.findUnique({ where: { barcode: food.barcode } });
            if (existing) {
              await prisma.foodItem.update({
                where: { barcode: food.barcode },
                data: {
                  name: food.name,
                  brand: food.brand,
                  servingSize: food.servingSize,
                  servingUnit: food.servingUnit,
                  calories: food.calories,
                  proteinG: food.proteinG,
                  carbsG: food.carbsG,
                  fatG: food.fatG,
                  fiberG: food.fiberG,
                  sugarG: food.sugarG,
                  saturatedFat_g: food.saturatedFatG,
                  cholesterol_mg: food.cholesterolMg,
                  vitaminA_IU: food.vitaminA_IU,
                  vitaminC_mg: food.vitaminC_mg,
                  vitaminD_IU: food.vitaminD_IU,
                  calcium_mg: food.calcium_mg,
                  iron_mg: food.iron_mg,
                  potassium_mg: food.potassium_mg,
                  sodium_mg: food.sodium_mg,
                  source: food.source,
                },
              });
              upserted++;
            } else {
              await prisma.foodItem.create({
                data: {
                  name: food.name,
                  brand: food.brand,
                  barcode: food.barcode,
                  servingSize: food.servingSize,
                  servingUnit: food.servingUnit,
                  calories: food.calories,
                  proteinG: food.proteinG,
                  carbsG: food.carbsG,
                  fatG: food.fatG,
                  fiberG: food.fiberG,
                  sugarG: food.sugarG,
                  saturatedFat_g: food.saturatedFatG,
                  cholesterol_mg: food.cholesterolMg,
                  vitaminA_IU: food.vitaminA_IU,
                  vitaminC_mg: food.vitaminC_mg,
                  vitaminD_IU: food.vitaminD_IU,
                  calcium_mg: food.calcium_mg,
                  iron_mg: food.iron_mg,
                  potassium_mg: food.potassium_mg,
                  sodium_mg: food.sodium_mg,
                  source: food.source,
                },
              });
              inserted++;
            }
          } else {
            // Upsert by name + brand combo
            const existing = await prisma.foodItem.findFirst({
              where: { name: food.name, brand: food.brand || null },
            });
            if (existing) {
              await prisma.foodItem.update({
                where: { id: existing.id },
                data: {
                  servingSize: food.servingSize,
                  servingUnit: food.servingUnit,
                  calories: food.calories,
                  proteinG: food.proteinG,
                  carbsG: food.carbsG,
                  fatG: food.fatG,
                  fiberG: food.fiberG,
                  sugarG: food.sugarG,
                  saturatedFat_g: food.saturatedFatG,
                  cholesterol_mg: food.cholesterolMg,
                  vitaminA_IU: food.vitaminA_IU,
                  vitaminC_mg: food.vitaminC_mg,
                  vitaminD_IU: food.vitaminD_IU,
                  calcium_mg: food.calcium_mg,
                  iron_mg: food.iron_mg,
                  potassium_mg: food.potassium_mg,
                  sodium_mg: food.sodium_mg,
                  source: food.source,
                },
              });
              upserted++;
            } else {
              await prisma.foodItem.create({
                data: {
                  name: food.name,
                  brand: food.brand,
                  servingSize: food.servingSize,
                  servingUnit: food.servingUnit,
                  calories: food.calories,
                  proteinG: food.proteinG,
                  carbsG: food.carbsG,
                  fatG: food.fatG,
                  fiberG: food.fiberG,
                  sugarG: food.sugarG,
                  saturatedFat_g: food.saturatedFatG,
                  cholesterol_mg: food.cholesterolMg,
                  vitaminA_IU: food.vitaminA_IU,
                  vitaminC_mg: food.vitaminC_mg,
                  vitaminD_IU: food.vitaminD_IU,
                  calcium_mg: food.calcium_mg,
                  iron_mg: food.iron_mg,
                  potassium_mg: food.potassium_mg,
                  sodium_mg: food.sodium_mg,
                  source: food.source,
                },
              });
              inserted++;
            }
          }
        })
      );
    }

    res.status(201).json({
      message: 'Import completed',
      total: foods.length,
      inserted,
      upserted,
      errors: 0,
    });
  } catch (error) {
    next(error);
  }
});

router.get('/nutrition/food-database/stats', authMiddleware, async (_req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const totalFoods = await prisma.foodItem.count();
    const lastUpdated = await prisma.foodItem.findFirst({
      orderBy: { updatedAt: 'desc' },
      select: { updatedAt: true },
    });
    const sources = await prisma.foodItem.groupBy({
      by: ['source'],
      _count: { id: true },
    });

    res.json({
      totalFoods,
      lastUpdated: lastUpdated?.updatedAt || null,
      sources: sources.map((s) => ({ source: s.source || 'unknown', count: s._count.id })),
    });
  } catch (error) {
    next(error);
  }
});

// ─── FOOD SEARCH (Open Food Facts) ──────────────

router.get('/nutrition/food-search', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const query = (req.query.q as string) || '';
    const page = parseInt(req.query.page as string, 10) || 1;

    if (!query.trim()) {
      return res.status(400).json({ error: 'Search query (q) is required' });
    }

    const results = await searchFoods(query, page);
    res.json(results);
  } catch (error) {
    next(error);
  }
});

router.get('/nutrition/food-search/barcode/:barcode', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { barcode } = req.params;
    if (!barcode) return res.status(400).json({ error: 'Barcode is required' });

    const product = await getFoodByBarcode(barcode);
    if (!product) return res.status(404).json({ error: 'Product not found' });

    res.json(product);
  } catch (error) {
    next(error);
  }
});

// Compat alias — mobile app uses /nutrition/search
router.get('/nutrition/search', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const query = (req.query.q as string) || '';
    if (!query.trim()) return res.json({ results: [] });

    const data = await searchFoods(query, 1);
    const results = data.items.map((item) => ({
      foodName: item.foodName,
      brandName: item.brandName,
      calories: item.calories,
      macros: item.macros ? {
        protein: item.macros.proteinG,
        carbs: item.macros.carbsG,
        fat: item.macros.fatG,
      } : undefined,
      servingQty: item.servingQty,
      servingUnit: item.servingUnit,
    }));
    res.json({ results });
  } catch (error) {
    next(error);
  }
});

// ─── GROCERY LIST ──────────────────────────────

router.get('/nutrition/grocery-list', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    // Get current week's grocery list (week starting Monday)
    const now = new Date();
    const dayOfWeek = now.getDay();
    const monday = new Date(now);
    monday.setDate(now.getDate() - ((dayOfWeek + 6) % 7));
    monday.setHours(0, 0, 0, 0);

    const lists = await prisma.groceryList.findMany({
      where: { userId: user.id, weekStart: { gte: monday } },
      orderBy: { weekStart: 'desc' },
      take: 1,
    });

    res.json(lists[0] || null);
  } catch (error) {
    next(error);
  }
});

router.post('/nutrition/grocery-list/generate', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true, profile: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const activeMealPlan = await prisma.mealPlan.findFirst({
      where: { userId: user.id },
      orderBy: { generatedAt: 'desc' },
    });

    const generator = new AINutritionPlanGeneratorAdapter(aiConfig);
    const groceryList = await generator.generateGroceryList(
      activeMealPlan as any,
      aiConfig,
    );

    res.json(groceryList);
  } catch (error) {
    next(error);
  }
});

router.patch('/nutrition/grocery-list/:itemId', authMiddleware, validate({ body: groceryItemUpdateSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const list = await prisma.groceryList.findFirst({ where: { userId: user.id }, orderBy: { weekStart: 'desc' } });
    if (!list) return res.status(404).json({ error: 'Grocery list not found' });

    const items = (list.items as Prisma.InputJsonValue[]) || [];
    const updatedItems = items.map((item: any, idx: number) =>
      idx.toString() === req.params.itemId ? { ...item, purchased: req.body.purchased } : item
    );

    await prisma.groceryList.update({
      where: { id: list.id },
      data: { items: updatedItems },
    });

    res.json({ message: 'Item updated' });
  } catch (error) {
    next(error);
  }
});

router.post('/nutrition/grocery-list/export', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const list = await prisma.groceryList.findFirst({ where: { userId: user.id }, orderBy: { weekStart: 'desc' } });
    if (!list) return res.status(404).json({ error: 'Grocery list not found' });

    const items = list.items as any[];
    const text = items.map((i: any) =>
      `[${i.purchased ? 'x' : ' '}] ${i.name} - ${i.quantity} ${i.unit}${i.healthySwap ? ` (swap: ${i.healthySwap})` : ''}`
    ).join('\n');

    res.setHeader('Content-Type', 'text/plain');
    res.setHeader('Content-Disposition', `attachment; filename="grocery-list-${list.weekStart.toISOString().slice(0, 10)}.txt"`);
    res.send(text);
  } catch (error) {
    next(error);
  }
});

// ─── MEAL PREP GUIDE ───────────────────────────

router.post('/nutrition/prep-guide/generate', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const activeMealPlan = await prisma.mealPlan.findFirst({
      where: { userId: user.id },
      orderBy: { generatedAt: 'desc' },
    });

    if (!activeMealPlan) {
      return res.status(400).json({ error: 'No meal plan found. Generate a meal plan first.' });
    }

    const generator = new AINutritionPlanGeneratorAdapter(aiConfig);
    const prepGuide = await generator.generateMorningPrep(
      activeMealPlan as any,
      aiConfig,
    );

    // Save generated prep tasks to database
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const savedTasks = await Promise.all(
      prepGuide.dailyPrep.map((day) =>
        prisma.mealPrepTask.create({
          data: {
            userId: user.id,
            mealPlanId: activeMealPlan.id,
            date: new Date(today.getTime() + (day.day - 1) * 86400000),
            mealType: 'dinner',
            tasks: day.tasks.map((t) => ({
              description: `${t.mealName}: ${t.task}`,
              timeOfDay: 'morning' as const,
              completed: false,
              prepAdvice: `Est. ${t.estimatedMinutes} min`,
            })),
            isComplete: false,
          },
        })
      )
    );

    res.status(201).json({ prepGuide, savedTasks });
  } catch (error) {
    next(error);
  }
});

router.get('/nutrition/prep-guide/today', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const tasks = await prisma.mealPrepTask.findMany({
      where: {
        userId: user.id,
        date: { gte: today, lt: tomorrow },
      },
    });

    res.json(tasks);
  } catch (error) {
    next(error);
  }
});

router.patch('/nutrition/prep-guide/:taskId/complete', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const task = await prisma.mealPrepTask.update({
      where: { id: req.params.taskId },
      data: { isComplete: true },
    });
    res.json(task);
  } catch (error) {
    next(error);
  }
});

export default router;
