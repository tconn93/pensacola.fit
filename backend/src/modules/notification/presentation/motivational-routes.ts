/**
 * Motivational notification routes.
 * POST /api/notifications/motivational/trigger — coach manually triggers motivational check
 * GET  /api/notifications/motivational/config  — get coach's auto-message preferences
 * PUT  /api/notifications/motivational/config  — set coach's auto-message preferences
 */
import { Router } from 'express';
import type { Response, NextFunction } from 'express';
import { authMiddleware, type AuthRequest } from '../../../infrastructure/middleware/auth.js';
import { requireRole } from '../../../infrastructure/middleware/requireRole.js';
import { validate } from '../../../infrastructure/middleware/validate.js';
import { z } from 'zod';
import { checkMotivationalTriggers, getConfig, setConfig } from '../../../infrastructure/motivational-scheduler.js';
import pino from 'pino';

const router = Router();
const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

const updateConfigSchema = z.object({
  enabledTypes: z.array(z.string()).optional(),
  morningCheckTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  eveningCheckTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  frequency: z.enum(['hourly', 'morning_only', 'twice_daily']).optional(),
});

router.post('/notifications/motivational/trigger', authMiddleware, requireRole('COACH', 'ADMIN'), async (_req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const result = await checkMotivationalTriggers();
    logger.info({ result }, 'Manual motivational trigger');
    res.json({ message: 'Motivational check complete', ...result });
  } catch (error) {
    next(error);
  }
});

router.get('/notifications/motivational/config', authMiddleware, requireRole('COACH', 'ADMIN'), async (_req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const config = await getConfig();
    res.json(config);
  } catch (error) {
    next(error);
  }
});

router.put('/notifications/motivational/config', authMiddleware, requireRole('COACH', 'ADMIN'), validate({ body: updateConfigSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const config = await setConfig(req.body);
    res.json(config);
  } catch (error) {
    next(error);
  }
});

export default router;
