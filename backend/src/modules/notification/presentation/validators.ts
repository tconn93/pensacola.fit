/**
 * Notification Zod validation schemas.
 */
import { z } from 'zod';

export const subscribePushSchema = z.object({
  token: z.string().min(1),
  platform: z.enum(['ios', 'android', 'web']),
});

export const unsubscribePushSchema = z.object({
  token: z.string().min(1),
});

export const sendNotificationSchema = z.object({
  clientIds: z.array(z.string()).min(1),
  title: z.string().min(1).max(200),
  body: z.string().min(1).max(1000),
  channel: z.string().max(50).optional().default('general'),
  data: z.record(z.unknown()).optional(),
});
