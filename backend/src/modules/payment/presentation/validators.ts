/**
 * Payment Zod validation schemas.
 */
import { z } from 'zod';

export const checkoutSchema = z.object({
  productId: z.string(),
  quantity: z.number().int().min(1).max(100).optional().default(1),
  successUrl: z.string().url().optional(),
  cancelUrl: z.string().url().optional(),
});

export const portalSchema = z.object({
  returnUrl: z.string().url().optional(),
});
