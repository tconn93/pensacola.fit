/**
 * Consent routes.
 * POST /api/consent/record       — save consent records (called on signup)
 * GET  /api/consent/status/:userId — get user's current consent status
 */
import { Router } from 'express';
import type { Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware, type AuthRequest } from '../../../infrastructure/middleware/auth.js';
import { validate } from '../../../infrastructure/middleware/validate.js';
import { consentRecordBatchSchema } from './validators.js';

const router = Router();
const prisma = new PrismaClient();

// ─── SAVE CONSENT RECORDS ────────────────────────

router.post(
  '/consent/record',
  authMiddleware,
  validate({ body: consentRecordBatchSchema }),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user?.uid) {
        return res.status(401).json({ error: 'No user in token' });
      }

      const user = await prisma.user.findUnique({
        where: { firebaseUid: req.user.uid },
        select: { id: true },
      });
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      const { records } = req.body as {
        records: Array<{
          type: string;
          version: string;
          accepted: boolean;
        }>;
      };

      // Upsert each consent record (idempotent — accept-once per version)
      const results = await Promise.all(
        records.map((record) =>
          prisma.consentRecord.upsert({
            where: {
              userId_type_version: {
                userId: user.id,
                type: record.type,
                version: record.version,
              },
            },
            update: {
              accepted: record.accepted,
              ipAddress: req.ip || req.socket.remoteAddress || 'unknown',
            },
            create: {
              userId: user.id,
              type: record.type,
              version: record.version,
              accepted: record.accepted,
              ipAddress: req.ip || req.socket.remoteAddress || 'unknown',
            },
          })
        )
      );

      res.status(201).json({ records: results, message: 'Consent records saved' });
    } catch (error) {
      next(error);
    }
  },
);

// ─── GET CONSENT STATUS ────────────────────────

router.get(
  '/consent/status/:userId',
  authMiddleware,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user?.uid) {
        return res.status(401).json({ error: 'No user in token' });
      }

      const requestingUser = await prisma.user.findUnique({
        where: { firebaseUid: req.user.uid },
        select: { id: true, role: true },
      });
      if (!requestingUser) {
        return res.status(404).json({ error: 'User not found' });
      }

      const { userId } = req.params;

      // Users can only see their own consent status; admins can see anyone's
      if (requestingUser.role !== 'ADMIN' && requestingUser.id !== userId) {
        return res.status(403).json({ error: 'Unauthorized' });
      }

      // Get the latest consent record for each type
      const consentTypes = ['privacy_policy', 'terms_of_service', 'data_processing', 'marketing'] as const;

      const records = await Promise.all(
        consentTypes.map((type) =>
          prisma.consentRecord.findFirst({
            where: { userId, type },
            orderBy: { createdAt: 'desc' },
          })
        )
      );

      const status: Record<string, { accepted: boolean; version: string | null; acceptedAt: string | null }> = {};
      for (const record of records) {
        if (record) {
          status[record.type] = {
            accepted: record.accepted,
            version: record.version,
            acceptedAt: record.createdAt.toISOString(),
          };
        } else {
          status[consentTypes[records.indexOf(record)]] = {
            accepted: false,
            version: null,
            acceptedAt: null,
          };
        }
      }

      // Rebuild status with proper keys
      const consentStatus: Record<string, unknown> = {};
      for (const type of consentTypes) {
        const r = records.find((rec) => rec?.type === type);
        consentStatus[type] = r
          ? { accepted: r.accepted, version: r.version, acceptedAt: r.createdAt.toISOString() }
          : { accepted: false, version: null, acceptedAt: null };
      }

      res.json({ userId, consent: consentStatus });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
