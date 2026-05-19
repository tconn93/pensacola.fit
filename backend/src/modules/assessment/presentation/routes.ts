/**
 * Assessment routes.
 * POST   /assessments/templates               — coach creates a form template
 * GET    /assessments/templates               — coach's templates + defaults
 * GET    /assessments/templates/:id           — template detail
 * PUT    /assessments/templates/:id           — update template
 * DELETE /assessments/templates/:id           — delete template
 * POST   /assessments/templates/:id/submit    — client submits response
 * GET    /assessments/responses/client/:clientId — coach views client's responses
 * GET    /assessments/responses/:id           — single response detail
 * POST   /assessments/responses/:id/review    — coach marks as reviewed
 * POST   /assessments/templates/:id/assign    — assign template to clients
 */
import { Router } from 'express';
import type { Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware, type AuthRequest } from '../../../infrastructure/middleware/auth.js';
import { requireRole } from '../../../infrastructure/middleware/requireRole.js';
import { validate } from '../../../infrastructure/middleware/validate.js';
import {
  createTemplateSchema,
  updateTemplateSchema,
  submitResponseSchema,
  reviewResponseSchema,
  assignTemplateSchema,
} from './validators.js';

const router = Router();
const prisma = new PrismaClient();

// ──────────────────────────────────────────────
// TEMPLATE CRUD
// ──────────────────────────────────────────────

// POST /assessments/templates — coach creates template
router.post(
  '/assessments/templates',
  authMiddleware,
  requireRole('COACH', 'ADMIN'),
  validate({ body: createTemplateSchema }),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
      const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
      if (!user) return res.status(404).json({ error: 'User not found' });

      const template = await prisma.assessmentTemplate.create({
        data: {
          coachId: user.id,
          name: req.body.name,
          description: req.body.description,
          fields: req.body.fields,
        },
      });

      res.status(201).json(template);
    } catch (error) {
      next(error);
    }
  },
);

// GET /assessments/templates — coach's templates + defaults
router.get(
  '/assessments/templates',
  authMiddleware,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
      const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true, role: true } });
      if (!user) return res.status(404).json({ error: 'User not found' });

      // Coach sees their own templates + defaults
      // Client sees defaults + templates assigned to them
      if (user.role === 'COACH' || user.role === 'ADMIN') {
        const templates = await prisma.assessmentTemplate.findMany({
          where: {
            OR: [
              { coachId: user.id },
              { isDefault: true },
            ],
          },
          include: { _count: { select: { responses: true } } },
          orderBy: [{ isDefault: 'desc' }, { updatedAt: 'desc' }],
        });
        res.json(templates);
      } else {
        // Client sees default templates
        const templates = await prisma.assessmentTemplate.findMany({
          where: { isDefault: true },
          include: { _count: { select: { responses: true } } },
          orderBy: { updatedAt: 'desc' },
        });
        res.json(templates);
      }
    } catch (error) {
      next(error);
    }
  },
);

// GET /assessments/templates/:id
router.get(
  '/assessments/templates/:id',
  authMiddleware,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const template = await prisma.assessmentTemplate.findUnique({
        where: { id: req.params.id },
        include: { _count: { select: { responses: true } } },
      });
      if (!template) return res.status(404).json({ error: 'Template not found' });
      res.json(template);
    } catch (error) {
      next(error);
    }
  },
);

// PUT /assessments/templates/:id
router.put(
  '/assessments/templates/:id',
  authMiddleware,
  requireRole('COACH', 'ADMIN'),
  validate({ body: updateTemplateSchema }),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
      const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
      if (!user) return res.status(404).json({ error: 'User not found' });

      const existing = await prisma.assessmentTemplate.findUnique({ where: { id: req.params.id } });
      if (!existing) return res.status(404).json({ error: 'Template not found' });
      if (existing.coachId !== user.id && !existing.isDefault) {
        return res.status(403).json({ error: 'Not your template' });
      }

      // If duplicating a default template, create a new one instead of mutating the default
      if (existing.isDefault && existing.coachId === null) {
        const newTemplate = await prisma.assessmentTemplate.create({
          data: {
            coachId: user.id,
            name: req.body.name ?? existing.name,
            description: req.body.description ?? existing.description,
            fields: (req.body.fields ?? existing.fields) as any,
            isDefault: false,
          },
        });
        return res.json(newTemplate);
      }

      const updated = await prisma.assessmentTemplate.update({
        where: { id: req.params.id },
        data: {
          ...(req.body.name !== undefined && { name: req.body.name }),
          ...(req.body.description !== undefined && { description: req.body.description }),
          ...(req.body.fields !== undefined && { fields: req.body.fields as any }),
        },
      });

      res.json(updated);
    } catch (error) {
      next(error);
    }
  },
);

// DELETE /assessments/templates/:id
router.delete(
  '/assessments/templates/:id',
  authMiddleware,
  requireRole('COACH', 'ADMIN'),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
      const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
      if (!user) return res.status(404).json({ error: 'User not found' });

      const existing = await prisma.assessmentTemplate.findUnique({ where: { id: req.params.id } });
      if (!existing) return res.status(404).json({ error: 'Template not found' });
      if (existing.isDefault) return res.status(403).json({ error: 'Cannot delete default templates' });
      if (existing.coachId !== user.id) return res.status(403).json({ error: 'Not your template' });

      await prisma.assessmentTemplate.delete({ where: { id: req.params.id } });
      res.json({ success: true });
    } catch (error) {
      next(error);
    }
  },
);

// ──────────────────────────────────────────────
// RESPONSES
// ──────────────────────────────────────────────

// POST /assessments/templates/:id/submit — client submits response
router.post(
  '/assessments/templates/:id/submit',
  authMiddleware,
  requireRole('CLIENT'),
  validate({ body: submitResponseSchema }),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
      const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true, coachId: true } });
      if (!user) return res.status(404).json({ error: 'User not found' });

      const template = await prisma.assessmentTemplate.findUnique({ where: { id: req.params.id } });
      if (!template) return res.status(404).json({ error: 'Template not found' });

      // Find the coach — either the template owner or the client's assigned coach
      const coachId = template.coachId ?? user.coachId;
      if (!coachId) return res.status(400).json({ error: 'No coach assigned' });

      // Check if already submitted (upsert by templateId + clientId)
      const existing = await prisma.assessmentResponse.findFirst({
        where: { templateId: template.id, clientId: user.id },
        orderBy: { submittedAt: 'desc' },
      });

      if (existing && !existing.reviewedAt) {
        // Update existing un-reviewed response
        const updated = await prisma.assessmentResponse.update({
          where: { id: existing.id },
          data: { responses: req.body.responses as any, submittedAt: new Date() },
        });
        return res.json(updated);
      }

      const response = await prisma.assessmentResponse.create({
        data: {
          templateId: template.id,
          clientId: user.id,
          coachId,
          responses: req.body.responses as any,
        },
      });

      res.status(201).json(response);
    } catch (error) {
      next(error);
    }
  },
);

// GET /assessments/responses/client/:clientId — coach views client's responses
router.get(
  '/assessments/responses/client/:clientId',
  authMiddleware,
  requireRole('COACH', 'ADMIN'),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const responses = await prisma.assessmentResponse.findMany({
        where: { clientId: req.params.clientId },
        include: { template: { select: { name: true, fields: true } } },
        orderBy: { submittedAt: 'desc' },
      });
      res.json(responses);
    } catch (error) {
      next(error);
    }
  },
);

// GET /assessments/responses/:id — single response detail
router.get(
  '/assessments/responses/:id',
  authMiddleware,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const response = await prisma.assessmentResponse.findUnique({
        where: { id: req.params.id },
        include: { template: { select: { name: true, fields: true } } },
      });
      if (!response) return res.status(404).json({ error: 'Response not found' });
      res.json(response);
    } catch (error) {
      next(error);
    }
  },
);

// POST /assessments/responses/:id/review — coach marks as reviewed
router.post(
  '/assessments/responses/:id/review',
  authMiddleware,
  requireRole('COACH', 'ADMIN'),
  validate({ body: reviewResponseSchema }),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const updated = await prisma.assessmentResponse.update({
        where: { id: req.params.id },
        data: {
          reviewedAt: new Date(),
          coachNotes: req.body.coachNotes,
        },
      });
      res.json(updated);
    } catch (error) {
      next(error);
    }
  },
);

// ──────────────────────────────────────────────
// ASSIGNMENT
// ──────────────────────────────────────────────

// POST /assessments/templates/:id/assign — assign template to clients
router.post(
  '/assessments/templates/:id/assign',
  authMiddleware,
  requireRole('COACH', 'ADMIN'),
  validate({ body: assignTemplateSchema }),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
      const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
      if (!user) return res.status(404).json({ error: 'User not found' });

      const template = await prisma.assessmentTemplate.findUnique({ where: { id: req.params.id } });
      if (!template) return res.status(404).json({ error: 'Template not found' });

      // Send notifications to assigned clients (fire-and-forget)
      const { clientIds } = req.body as { clientIds: string[] };

      // Create notification log entries for each client
      await prisma.notificationLog.createMany({
        data: clientIds.map((clientId) => ({
          userId: clientId,
          title: 'New Assessment',
          body: `Your coach assigned "${template.name}" — please fill it out.`,
          channel: 'general',
          data: { templateId: template.id, type: 'assessment_assigned' },
        })),
      });

      res.json({ assignedCount: clientIds.length });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
