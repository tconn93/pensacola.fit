/**
 * Video call Zod validation schemas.
 */
import { z } from 'zod';

export const createRoomSchema = z.object({
  conversationId: z.string().optional(),
  calendarEventId: z.string().optional(),
  title: z.string().max(200).optional(),
});
