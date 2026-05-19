/**
 * Branding Zod validation schemas.
 */
import { z } from 'zod';

export const updateBrandingSchema = z.object({
  appName: z.string().min(1).max(100).optional(),
  primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  secondaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  welcomeVideoUrl: z.string().url().optional().nullable(),
  customBadges: z.array(z.record(z.unknown())).optional(),
  brandingTier: z.enum(['PRO', 'STUDIO']).optional(),
  iosAppStoreUrl: z.string().url().optional().nullable(),
  androidAppStoreUrl: z.string().url().optional().nullable(),
});
