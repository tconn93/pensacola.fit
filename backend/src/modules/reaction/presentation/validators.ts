/**
 * Reaction Zod validation schemas.
 */
import { z } from 'zod';

const VALID_EMOJIS = ['👏', '🔥', '💪', '🎉', '❤️', '🙌'] as const;
const VALID_TARGET_TYPES = ['message', 'check_in', 'post', 'challenge_entry'] as const;

export const addReactionSchema = z.object({
  targetType: z.enum(VALID_TARGET_TYPES),
  targetId: z.string().min(1),
  emoji: z.enum(VALID_EMOJIS),
});

export const removeReactionSchema = z.object({
  targetType: z.enum(VALID_TARGET_TYPES),
  targetId: z.string().min(1),
  emoji: z.enum(VALID_EMOJIS),
});

export const reactionsQuerySchema = z.object({
  targetType: z.enum(VALID_TARGET_TYPES),
  targetId: z.string().min(1),
});
