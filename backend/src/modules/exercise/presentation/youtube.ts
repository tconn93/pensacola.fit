/**
 * YouTube video import endpoint.
 * POST /api/exercises/youtube-import
 *
 * Extracts YouTube video metadata via the free oEmbed API.
 * If exerciseId is provided, updates that exercise's videoUrl to the embed URL.
 */
import { Router } from 'express';
import type { Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import pino from 'pino';

import { authMiddleware, type AuthRequest } from '../../../infrastructure/middleware/auth.js';
import { requireRole } from '../../../infrastructure/middleware/requireRole.js';
import { validate } from '../../../infrastructure/middleware/validate.js';
import { z } from 'zod';

const router = Router();
const prisma = new PrismaClient();
const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

// ── Validation ─────────────────────────────────────────────────────────────

const youtubeImportSchema = z.object({
  youtubeUrl: z.string().url().min(1),
  exerciseId: z.string().optional(),
});

// ── YouTube ID Extraction ──────────────────────────────────────────────────

/**
 * Extract the YouTube video ID from various URL formats:
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://youtu.be/VIDEO_ID
 * - https://www.youtube.com/embed/VIDEO_ID
 * - https://www.youtube.com/shorts/VIDEO_ID
 * - https://www.youtube.com/live/VIDEO_ID
 * - https://m.youtube.com/watch?v=VIDEO_ID
 */
function extractYouTubeId(url: string): string | null {
  try {
    const parsed = new URL(url);

    // youtu.be short URL
    if (parsed.hostname === 'youtu.be') {
      return parsed.pathname.slice(1).split('/')[0] || null;
    }

    // youtube.com variants
    if (parsed.hostname.includes('youtube.com')) {
      // /watch?v=VIDEO_ID
      if (parsed.pathname === '/watch') {
        return parsed.searchParams.get('v') || null;
      }
      // /embed/VIDEO_ID, /shorts/VIDEO_ID, /live/VIDEO_ID, /v/VIDEO_ID
      const pathMatch = parsed.pathname.match(/^\/(embed|shorts|live|v)\/([^/?]+)/);
      if (pathMatch) {
        return pathMatch[2];
      }
    }

    return null;
  } catch {
    return null;
  }
}

// ── Route ──────────────────────────────────────────────────────────────────

router.post(
  '/exercises/youtube-import',
  authMiddleware,
  requireRole('COACH', 'ADMIN'),
  validate({ body: youtubeImportSchema }),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { youtubeUrl, exerciseId } = req.body;

      // Extract video ID
      const videoId = extractYouTubeId(youtubeUrl);
      if (!videoId) {
        return res.status(400).json({
          error: 'Could not extract YouTube video ID from URL',
          hint: 'Supported formats: youtube.com/watch?v=, youtu.be/, youtube.com/embed/, youtube.com/shorts/',
        });
      }

      // Call YouTube oEmbed API (free, no API key required)
      const oembedUrl = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`;
      logger.info({ videoId, oembedUrl }, 'Fetching YouTube oEmbed');

      let title = `YouTube Video (${videoId})`;
      let thumbnailUrl = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;

      try {
        const oembedResponse = await fetch(oembedUrl);
        if (oembedResponse.ok) {
          const oembedData = (await oembedResponse.json()) as { title?: string; thumbnail_url?: string };
          if (oembedData.title) title = oembedData.title;
          if (oembedData.thumbnail_url) thumbnailUrl = oembedData.thumbnail_url;
        } else {
          logger.warn({ videoId, status: oembedResponse.status }, 'YouTube oEmbed request failed, using fallback metadata');
        }
      } catch (fetchError) {
        logger.warn({ videoId, err: fetchError }, 'YouTube oEmbed fetch error, using fallback metadata');
      }

      const embedUrl = `https://www.youtube.com/embed/${videoId}`;

      const metadata = { title, thumbnailUrl, embedUrl, videoId };

      // If exerciseId is provided, update the exercise's videoUrl
      if (exerciseId) {
        const exercise = await prisma.exercise.findUnique({ where: { id: exerciseId } });
        if (!exercise) {
          return res.status(404).json({ error: 'Exercise not found' });
        }

        await prisma.exercise.update({
          where: { id: exerciseId },
          data: { videoUrl: embedUrl },
        });

        logger.info({ exerciseId, videoId, title }, 'Exercise video URL updated');
        return res.json({
          message: 'Exercise video URL updated',
          exerciseId,
          ...metadata,
        });
      }

      // No exerciseId — just return the metadata for the coach to use
      res.json(metadata);
    } catch (error) {
      next(error);
    }
  },
);

export default router;
