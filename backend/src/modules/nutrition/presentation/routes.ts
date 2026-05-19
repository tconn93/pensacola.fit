/**
 * Nutrition routes.
 * GET    /api/nutrition/plans              — user's meal plans (existing)
 * POST   /api/nutrition/plans              — create meal plan
 * GET    /api/nutrition/plans/:id          — plan detail
 * POST   /api/nutrition/food-entries       — log food entry
 * GET    /api/nutrition/food-entries       — daily log with macros
 * POST   /api/nutrition/food-entries/photo — upload meal photo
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
import {
  foodEntrySchema,
  foodEntryQuerySchema,
  mealPlanCreateSchema,
  groceryItemUpdateSchema,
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

router.get('/nutrition/food-entries', authMiddleware, validate({ query: foodEntryQuerySchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const { date, cursor, limit } = req.query as any;

    const where: any = { userId: user.id };
    if (date) {
      const d = new Date(date);
      where.date = {
        gte: new Date(d.toISOString().slice(0, 10)),
        lt: new Date(new Date(d.toISOString().slice(0, 10)).getTime() + 86400000),
      };
    }

    const entries = await prisma.foodEntry.findMany({
      where,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      take: limit,
      orderBy: { date: 'desc' },
    });

    // Aggregate daily macros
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
        }
        return acc;
      }, { calories: 0, macros: { proteinG: 0, carbsG: 0, fatG: 0, fiberG: 0 } });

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
