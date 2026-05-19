/**
 * Messaging Zod validation schemas.
 */
import { z } from 'zod';

export const createConversationSchema = z.object({
  participantIds: z.array(z.string()).min(1),
  title: z.string().max(200).optional(),
});

export const sendMessageSchema = z.object({
  content: z.string().min(1).max(5000),
  type: z.enum(['TEXT', 'VOICE_NOTE', 'IMAGE', 'FILE', 'VIDEO_CALL']).optional().default('TEXT'),
});

export const messagesQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
});
