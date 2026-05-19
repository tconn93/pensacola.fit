/**
 * Branding routes.
 * GET  /api/branding/:gymId         — public, returns BrandingConfig
 * PUT  /api/branding/:gymId         — coach/admin only
 * POST /api/branding/:gymId/logo    — upload logo
 * POST /api/branding/:gymId/splash  — upload splash
 * GET  /api/branding/:gymId/preview — theme preview
 */
import { Router } from 'express';
import type { Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware, type AuthRequest } from '../../../infrastructure/middleware/auth.js';
import { requireRole } from '../../../infrastructure/middleware/requireRole.js';
import { validate } from '../../../infrastructure/middleware/validate.js';
import { uploadLogo, uploadSplash } from '../../../infrastructure/middleware/upload.js';
import { updateBrandingSchema } from './validators.js';
import { PrismaBrandingAdapter } from '../infrastructure/adapters/PrismaBrandingAdapter.js';

const router = Router();
const prisma = new PrismaClient();
const brandingRepo = new PrismaBrandingAdapter(prisma);

// Public — no auth needed (mobile app startup)
router.get('/branding/:gymId', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const config = await brandingRepo.findByGymId(req.params.gymId);
    if (!config) {
      return res.status(404).json({ error: 'Branding config not found' });
    }
    res.json(config);
  } catch (error) {
    next(error);
  }
});

// Coach/Admin only
router.put('/branding/:gymId', authMiddleware, requireRole('COACH', 'ADMIN'), validate({ body: updateBrandingSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const config = await brandingRepo.upsert(req.params.gymId, req.body);
    res.json(config);
  } catch (error) {
    next(error);
  }
});

// Upload logo (multipart)
router.post('/branding/:gymId/logo', authMiddleware, requireRole('COACH', 'ADMIN'), (req: AuthRequest, res: Response, next: NextFunction) => {
  uploadLogo(req, res, async (err) => {
    if (err) return res.status(400).json({ error: err.message });
    try {
      if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
      // TODO: Upload to S3 / Firebase Storage, then store URL
      // For now, store a placeholder
      const logoUrl = `https://storage.example.com/branding/${req.params.gymId}/logo-${Date.now()}`;
      await brandingRepo.updateLogo(req.params.gymId, logoUrl);
      res.json({ logoUrl, message: 'Logo uploaded' });
    } catch (error) {
      next(error);
    }
  });
});

// Upload splash screen (multipart)
router.post('/branding/:gymId/splash', authMiddleware, requireRole('COACH', 'ADMIN'), (req: AuthRequest, res: Response, next: NextFunction) => {
  uploadSplash(req, res, async (err) => {
    if (err) return res.status(400).json({ error: err.message });
    try {
      if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
      const splashUrl = `https://storage.example.com/branding/${req.params.gymId}/splash-${Date.now()}`;
      await brandingRepo.updateSplash(req.params.gymId, splashUrl);
      res.json({ splashUrl, message: 'Splash uploaded' });
    } catch (error) {
      next(error);
    }
  });
});

// Theme preview
router.get('/branding/:gymId/preview', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const config = await brandingRepo.findByGymId(req.params.gymId);
    if (!config) {
      return res.status(404).json({ error: 'Branding config not found' });
    }
    res.json({
      theme: {
        primaryColor: (config as any).primaryColor || '#1a73e8',
        secondaryColor: (config as any).secondaryColor || '#34a853',
        accentColor: (config as any).accentColor || '#ea4335',
      },
      logoUrl: (config as any).logoUrl,
      appName: (config as any).appName,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
