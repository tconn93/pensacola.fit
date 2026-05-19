/**
 * Video call routes using Jitsi Meet (free, open-source, no API keys).
 *
 * POST   /api/video/rooms              — create a video call room
 * GET    /api/video/rooms/:roomId      — get room details
 * POST   /api/video/rooms/:roomId/join — log a join event
 */
import { Router } from 'express';
import type { Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import { authMiddleware, type AuthRequest } from '../../../infrastructure/middleware/auth.js';
import { validate } from '../../../infrastructure/middleware/validate.js';
import { createRoomSchema } from './validators.js';

const router = Router();
const prisma = new PrismaClient();

const JITSI_DOMAIN = 'meet.jit.si';
const ROOM_PREFIX = 'pensacola-fit';

function buildRoomUrl(roomName: string): string {
  return `https://${JITSI_DOMAIN}/${roomName}`;
}

/**
 * POST /api/video/rooms
 * Creates a video call room. If conversationId is provided, posts a VIDEO_CALL
 * message to that conversation. If calendarEventId is provided, updates the
 * calendar event with the videoRoomUrl.
 */
router.post(
  '/video/rooms',
  authMiddleware,
  validate({ body: createRoomSchema }),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
      const user = await prisma.user.findUnique({
        where: { firebaseUid: req.user.uid },
        select: { id: true },
      });
      if (!user) return res.status(404).json({ error: 'User not found' });

      const { conversationId, calendarEventId, title } = req.body;
      const roomName = `${ROOM_PREFIX}-${uuidv4()}`;
      const roomUrl = buildRoomUrl(roomName);

      // If for a conversation, create a VIDEO_CALL message
      if (conversationId) {
        await prisma.message.create({
          data: {
            conversationId,
            senderId: user.id,
            type: 'VIDEO_CALL',
            content: title
              ? `📹 Video call: ${title} — ${roomUrl}`
              : `📹 Video call started — ${roomUrl}`,
            videoRoomUrl: roomUrl,
            metadata: { roomName, title: title || null },
          },
        });

        await prisma.conversation.update({
          where: { id: conversationId },
          data: { updatedAt: new Date() },
        });
      }

      // If for a calendar event, update the event
      if (calendarEventId) {
        await prisma.calendarEvent.update({
          where: { id: calendarEventId },
          data: { videoRoomUrl: roomUrl },
        });
      }

      res.status(201).json({
        roomUrl,
        roomName,
        createdAt: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * GET /api/video/rooms/:roomId
 * Returns basic room details. Queries Message and CalendarEvent to see if
 * the room is associated with a conversation or event.
 */
router.get(
  '/video/rooms/:roomId',
  authMiddleware,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const roomName = req.params.roomId;
      const roomUrl = buildRoomUrl(roomName);

      const message = await prisma.message.findFirst({
        where: { videoRoomUrl: roomUrl },
        select: { id: true, conversationId: true, createdAt: true },
      });

      const calendarEvent = await prisma.calendarEvent.findFirst({
        where: { videoRoomUrl: roomUrl },
        select: { id: true, title: true, startTime: true, endTime: true },
      });

      res.json({
        roomUrl,
        roomName,
        conversationId: message?.conversationId ?? null,
        calendarEventId: calendarEvent?.id ?? null,
        calendarEventTitle: calendarEvent?.title ?? null,
        createdAt: message?.createdAt ?? null,
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * POST /api/video/rooms/:roomId/join
 * Logs a join event (currently a no-op placeholder for future analytics).
 */
router.post(
  '/video/rooms/:roomId/join',
  authMiddleware,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
      const roomName = req.params.roomId;
      const roomUrl = buildRoomUrl(roomName);

      res.json({
        roomUrl,
        roomName,
        joined: true,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
