/**
 * Calendar Zod validation schemas.
 */
import { z } from 'zod';

export const createEventSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  eventType: z.enum(['WORKOUT', 'APPOINTMENT', 'CLASS']),
  startTime: z.string().datetime(),
  endTime: z.string().datetime(),
  maxAttendees: z.number().int().min(1).max(100).optional(),
  location: z.string().max(500).optional(),
  isRecurring: z.boolean().optional().default(false),
  recurrenceRule: z.string().max(200).optional(),
});

export const updateEventSchema = createEventSchema.partial();
