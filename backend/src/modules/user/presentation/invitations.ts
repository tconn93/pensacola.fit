/**
 * Invitation routes.
 * Coaches create invite links for new clients. Clients sign up via invite token.
 * Token is a random UUID that pre-fills coach context, gym branding, and role on signup.
 */
import { Router } from 'express';
import type { Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import crypto from 'node:crypto';
import pino from 'pino';

import { authMiddleware, type AuthRequest } from '../../../infrastructure/middleware/auth.js';
import { requireRole } from '../../../infrastructure/middleware/requireRole.js';
import { validate } from '../../../infrastructure/middleware/validate.js';
import { z } from 'zod';

const router = Router();
const prisma = new PrismaClient();
const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

const createInviteSchema = z.object({
  email: z.string().email().optional(),
  message: z.string().max(500).optional(),
  expiresInDays: z.number().int().min(1).max(90).optional().default(30),
});

const INVITE_BASE_URL = process.env.INVITE_BASE_URL || process.env.FRONTEND_URL || 'http://localhost:3000';

// ─── COACH: Create invite link ──────────────────
router.post(
  '/coaches/:coachId/invitations',
  authMiddleware,
  requireRole('COACH', 'ADMIN'),
  validate({ body: createInviteSchema }),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { coachId } = req.params;
      const { email, message, expiresInDays } = req.body;

      // Verify coach exists and get their gym
      const coach = await prisma.user.findUnique({
        where: { id: coachId },
        select: { id: true, gymId: true, role: true },
      });

      if (!coach || (coach.role !== 'COACH' && coach.role !== 'ADMIN')) {
        return res.status(404).json({ error: 'Coach not found' });
      }

      if (!coach.gymId) {
        return res.status(400).json({
          error: 'Coach must belong to a gym to create invitations. Set up your gym in Settings first.',
        });
      }

      const token = crypto.randomUUID();
      const expiresAt = new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000);

      const invitation = await prisma.invitation.create({
        data: {
          gymId: coach.gymId,
          coachId,
          email: email ?? null,
          token,
          role: 'CLIENT',
          message: message ?? null,
          status: 'pending',
          expiresAt,
        },
      });

      const inviteUrl = `${INVITE_BASE_URL}/auth/signup?invite=${token}`;

      logger.info({ inviteId: invitation.id, coachId, email }, 'Invitation created');

      res.status(201).json({
        id: invitation.id,
        token,
        inviteUrl,
        email: invitation.email,
        status: invitation.status,
        expiresAt: invitation.expiresAt,
        message: invitation.message,
      });
    } catch (error) {
      next(error);
    }
  },
);

// ─── COACH: List invitations ────────────────────
router.get(
  '/coaches/:coachId/invitations',
  authMiddleware,
  requireRole('COACH', 'ADMIN'),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { coachId } = req.params;
      const status = req.query.status as string | undefined;

      const invitations = await prisma.invitation.findMany({
        where: {
          coachId,
          ...(status ? { status } : {}),
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
      });

      res.json(invitations);
    } catch (error) {
      next(error);
    }
  },
);

// ─── COACH: Revoke invitation ───────────────────
router.delete(
  '/coaches/:coachId/invitations/:invitationId',
  authMiddleware,
  requireRole('COACH', 'ADMIN'),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { invitationId } = req.params;

      const invitation = await prisma.invitation.update({
        where: { id: invitationId },
        data: { status: 'revoked' },
      });

      res.json({ id: invitation.id, status: invitation.status });
    } catch (error) {
      next(error);
    }
  },
);

// ─── PUBLIC: Look up invite token (no auth needed) ──
router.get(
  '/invitations/:token',
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { token } = req.params;

      const invitation = await prisma.invitation.findUnique({
        where: { token },
        include: {
          coach: {
            select: { id: true, email: true, profile: true },
          },
          gym: {
            include: {
              branding: true,
            },
          },
        },
      });

      if (!invitation) {
        return res.status(404).json({ error: 'Invitation not found' });
      }

      if (invitation.status !== 'pending') {
        return res.status(410).json({
          error: `This invitation has been ${invitation.status}`,
        });
      }

      if (new Date() > invitation.expiresAt) {
        return res.status(410).json({ error: 'This invitation has expired' });
      }

      res.json({
        token: invitation.token,
        email: invitation.email,
        message: invitation.message,
        coachName: (invitation.coach.profile as any)?.name ?? 'Your Coach',
        gymName: invitation.gym.name,
        branding: invitation.gym.branding,
      });
    } catch (error) {
      next(error);
    }
  },
);

// ─── Accept invitation (called on client signup) ──
router.post(
  '/invitations/:token/accept',
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { token } = req.params;

      const invitation = await prisma.invitation.findUnique({ where: { token } });

      if (!invitation || invitation.status !== 'pending') {
        return res.status(410).json({ error: 'Invalid or expired invitation' });
      }

      if (new Date() > invitation.expiresAt) {
        await prisma.invitation.update({
          where: { id: invitation.id },
          data: { status: 'expired' },
        });
        return res.status(410).json({ error: 'Invitation has expired' });
      }

      const updated = await prisma.invitation.update({
        where: { id: invitation.id },
        data: { status: 'accepted', acceptedAt: new Date() },
      });

      res.json({ id: updated.id, status: updated.status });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
