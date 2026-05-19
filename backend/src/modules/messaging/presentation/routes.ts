/**
 * Messaging routes.
 * GET    /api/conversations                    — user's conversations
 * POST   /api/conversations                    — create conversation
 * GET    /api/conversations/:id/messages       — messages
 * POST   /api/conversations/:id/messages       — send message (text)
 * POST   /api/conversations/:id/messages/voice — upload voice note
 * POST   /api/conversations/:id/messages/image — upload image
 */
import { Router } from 'express';
import type { Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware, type AuthRequest } from '../../../infrastructure/middleware/auth.js';
import { validate } from '../../../infrastructure/middleware/validate.js';
import { uploadSingle } from '../../../infrastructure/middleware/upload.js';
import { createConversationSchema, sendMessageSchema, messagesQuerySchema } from './validators.js';

const router = Router();
const prisma = new PrismaClient();

router.get('/conversations', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const participations = await prisma.conversationParticipant.findMany({
      where: { userId: user.id },
      include: {
        conversation: {
          include: {
            participants: {
              include: { user: { select: { id: true, email: true, profile: true } } },
            },
            messages: { take: 1, orderBy: { createdAt: 'desc' } },
          },
        },
      },
      orderBy: { conversation: { updatedAt: 'desc' } },
    });

    res.json(participations);
  } catch (error) {
    next(error);
  }
});

router.post('/conversations', authMiddleware, validate({ body: createConversationSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const allParticipantIds = [...new Set([user.id, ...req.body.participantIds])];

    const conversation = await prisma.conversation.create({
      data: {
        title: req.body.title || null,
        isGroup: allParticipantIds.length > 2,
        participants: {
          create: allParticipantIds.map((userId) => ({
            userId,
            joinedAt: new Date(),
          })),
        },
      },
      include: {
        participants: { include: { user: { select: { id: true, email: true, profile: true } } } },
      },
    });

    res.status(201).json(conversation);
  } catch (error) {
    next(error);
  }
});

router.get('/conversations/:id/messages', authMiddleware, validate({ query: messagesQuerySchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { cursor, limit } = req.query as any;

    const messages = await prisma.message.findMany({
      where: { conversationId: req.params.id },
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: { sender: { select: { id: true, email: true, profile: true } } },
    });

    const nextCursor = messages.length === limit ? messages[messages.length - 1].id : null;
    res.json({ data: messages.reverse(), nextCursor });
  } catch (error) {
    next(error);
  }
});

router.post('/conversations/:id/messages', authMiddleware, validate({ body: sendMessageSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const message = await prisma.message.create({
      data: {
        conversationId: req.params.id,
        senderId: user.id,
        type: req.body.type || 'TEXT',
        content: req.body.content,
      },
      include: { sender: { select: { id: true, email: true, profile: true } } },
    });

    // Update conversation timestamp
    await prisma.conversation.update({
      where: { id: req.params.id },
      data: { updatedAt: new Date() },
    });

    res.status(201).json(message);
  } catch (error) {
    next(error);
  }
});

router.post('/conversations/:id/messages/voice', authMiddleware, (req: AuthRequest, res: Response, next: NextFunction) => {
  uploadSingle(req, res, async (err) => {
    if (err) return res.status(400).json({ error: err.message });
    try {
      if (!req.file) return res.status(400).json({ error: 'No voice file uploaded' });
      if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
      const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
      if (!user) return res.status(404).json({ error: 'User not found' });

      const mediaUrl = `https://storage.example.com/voice/${req.params.id}/${Date.now()}.m4a`;
      const message = await prisma.message.create({
        data: {
          conversationId: req.params.id,
          senderId: user.id,
          type: 'VOICE_NOTE',
          mediaUrl,
          metadata: { duration: req.body.duration, mimeType: req.file.mimetype },
        },
      });

      await prisma.conversation.update({ where: { id: req.params.id }, data: { updatedAt: new Date() } });
      res.status(201).json(message);
    } catch (error) {
      next(error);
    }
  });
});

router.post('/conversations/:id/messages/image', authMiddleware, (req: AuthRequest, res: Response, next: NextFunction) => {
  uploadSingle(req, res, async (err) => {
    if (err) return res.status(400).json({ error: err.message });
    try {
      if (!req.file) return res.status(400).json({ error: 'No image file uploaded' });
      if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
      const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
      if (!user) return res.status(404).json({ error: 'User not found' });

      const mediaUrl = `https://storage.example.com/images/${req.params.id}/${Date.now()}.jpg`;
      const message = await prisma.message.create({
        data: {
          conversationId: req.params.id,
          senderId: user.id,
          type: 'IMAGE',
          mediaUrl,
          metadata: { mimeType: req.file.mimetype },
        },
      });

      await prisma.conversation.update({ where: { id: req.params.id }, data: { updatedAt: new Date() } });
      res.status(201).json(message);
    } catch (error) {
      next(error);
    }
  });
});

export default router;
