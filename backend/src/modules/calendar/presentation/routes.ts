/**
 * Calendar routes.
 * GET    /api/events          — user's calendar events
 * POST   /api/events          — create event (coach)
 * PUT    /api/events/:id      — update event
 * DELETE /api/events/:id      — delete event
 * POST   /api/events/:id/book — client self-books
 */
import { Router } from 'express';
import type { Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware, type AuthRequest } from '../../../infrastructure/middleware/auth.js';
import { requireRole } from '../../../infrastructure/middleware/requireRole.js';
import { validate } from '../../../infrastructure/middleware/validate.js';
import { createEventSchema, updateEventSchema } from './validators.js';

const router = Router();
const prisma = new PrismaClient();

router.get('/events', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true, role: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const startDate = req.query.start ? new Date(req.query.start as string) : new Date();
    const endDate = req.query.end
      ? new Date(req.query.end as string)
      : new Date(startDate.getTime() + 30 * 24 * 60 * 60 * 1000);

    if (user.role === 'COACH') {
      const events = await prisma.calendarEvent.findMany({
        where: {
          coachId: user.id,
          startTime: { gte: startDate, lte: endDate },
        },
        include: { bookings: { include: { user: { select: { id: true, email: true, profile: true } } } } },
        orderBy: { startTime: 'asc' },
      });
      return res.json(events);
    }

    // Client: events booked + events from their coach
    const bookings = await prisma.eventBooking.findMany({
      where: { userId: user.id },
      include: { event: { include: { bookings: true } } },
    });

    res.json(bookings.map((b) => b.event));
  } catch (error) {
    next(error);
  }
});

router.post('/events', authMiddleware, requireRole('COACH', 'ADMIN'), validate({ body: createEventSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const event = await prisma.calendarEvent.create({
      data: {
        ...req.body,
        coachId: user.id,
        startTime: new Date(req.body.startTime),
        endTime: new Date(req.body.endTime),
      },
    });

    res.status(201).json(event);
  } catch (error) {
    next(error);
  }
});

router.put('/events/:id', authMiddleware, requireRole('COACH', 'ADMIN'), validate({ body: updateEventSchema }), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const data: any = { ...req.body };
    if (data.startTime) data.startTime = new Date(data.startTime);
    if (data.endTime) data.endTime = new Date(data.endTime);

    const event = await prisma.calendarEvent.update({
      where: { id: req.params.id },
      data,
    });
    res.json(event);
  } catch (error) {
    next(error);
  }
});

router.delete('/events/:id', authMiddleware, requireRole('COACH', 'ADMIN'), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    await prisma.calendarEvent.delete({ where: { id: req.params.id } });
    res.json({ message: 'Event deleted' });
  } catch (error) {
    next(error);
  }
});

router.post('/events/:id/book', authMiddleware, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.uid) return res.status(401).json({ error: 'No user in token' });
    const user = await prisma.user.findUnique({ where: { firebaseUid: req.user.uid }, select: { id: true } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const booking = await prisma.eventBooking.create({
      data: {
        eventId: req.params.id,
        userId: user.id,
        status: 'confirmed',
      },
    });
    res.status(201).json(booking);
  } catch (error) {
    next(error);
  }
});

export default router;
