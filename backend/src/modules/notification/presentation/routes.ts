/**
 * Notification routes.
 * POST    /api/notifications/subscribe  — save push token
 * DELETE  /api/notifications/subscribe  — remove push token
 * POST    /api/notifications/send       — coach sends notification to client(s)
 */
import { Router } from 'express';
import type { Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import pino from 'pino';

import { authMiddleware, type AuthRequest } from '../../../infrastructure/middleware/auth.js';
import { requireRole } from '../../../infrastructure/middleware/requireRole.js';
import { validate } from '../../../infrastructure/middleware/validate.js';
import { subscribePushSchema, unsubscribePushSchema, sendNotificationSchema } from './validators.js';
import { sendMulticast } from '../../../infrastructure/fcm.js';

const router = Router();
const prisma = new PrismaClient();
const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

router.post('/notifications/subscribe', authMiddleware, validate({ body: subscribePushSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const token = await prisma.pushToken.upsert({
      where: { userId_token: { userId: user.id, token: req.body.token } },
      create: {
        userId: user.id,
        token: req.body.token,
        platform: req.body.platform,
      },
      update: {
        platform: req.body.platform,
        isActive: true,
      },
    });

    res.status(201).json({ message: 'Push token saved', token });
  } catch (error) {
    next(error);
  }
});

router.delete('/notifications/subscribe', authMiddleware, validate({ body: unsubscribePushSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    await prisma.pushToken.updateMany({
      where: { userId: user.id, token: req.body.token },
      data: { isActive: false },
    });

    res.json({ message: 'Push token removed' });
  } catch (error) {
    next(error);
  }
});

router.post('/notifications/send', authMiddleware, requireRole('COACH', 'ADMIN'), validate({ body: sendNotificationSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { clientIds, title, body, channel, data } = req.body;

    // Create notification logs for each client
    const logs = await Promise.all(
      clientIds.map((clientId: string) =>
        prisma.notificationLog.create({
          data: { userId: clientId, title, body, channel, data },
        })
      )
    );

    // Send push via FCM/APNs
    const pushTokens = await prisma.pushToken.findMany({
      where: { userId: { in: clientIds }, isActive: true },
      select: { token: true },
    });
    const tokens = [...new Set(pushTokens.map((t) => t.token))];
    const pushResult = await sendMulticast(tokens, {
      title,
      body,
      data: data as Record<string, string> | undefined,
    });

    logger.info({ count: clientIds.length, title, pushSent: pushResult.sent, pushFailed: pushResult.failed }, 'Notifications sent');

    res.json({
      message: `Notifications sent to ${clientIds.length} client(s)`,
      logCount: logs.length,
      pushSent: pushResult.sent,
      pushFailed: pushResult.failed,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
