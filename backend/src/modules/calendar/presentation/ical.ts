/**
 * iCalendar (.ics) feed generation for Pensacola.Fit.
 * GET /api/calendar/ical/:firebaseUid.ics
 *
 * Generates an iCal feed of a user's scheduled workouts, appointments, and classes.
 * The URL uses the Firebase UID as a stable, hard-to-guess identifier.
 */
import { Router } from 'express';
import type { Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import pino from 'pino';

const router = Router();
const prisma = new PrismaClient();
const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

// ── iCal Helpers ──────────────────────────────────────────────────────────

/** Escape iCal text fields */
function icalEscape(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '');
}

/** Format a Date to iCal DTSTART/DTEND format (UTC) */
function icalDate(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}


/** Generate a single VEVENT block */
function generateEvent(params: {
  uid: string;
  startTime: Date;
  endTime: Date;
  summary: string;
  description?: string;
  location?: string;
}): string {
  const lines: string[] = [];
  lines.push('BEGIN:VEVENT');
  lines.push(`UID:${params.uid}@pensacola.fit`);
  lines.push(`DTSTART:${icalDate(params.startTime)}`);
  lines.push(`DTEND:${icalDate(params.endTime)}`);
  lines.push(`DTSTAMP:${icalDate(new Date())}`);
  lines.push(`SUMMARY:${icalEscape(params.summary)}`);
  if (params.description) {
    lines.push(`DESCRIPTION:${icalEscape(params.description)}`);
  }
  if (params.location) {
    lines.push(`LOCATION:${icalEscape(params.location)}`);
  }
  lines.push('END:VEVENT');
  return lines.join('\r\n');
}

// ── Route ──────────────────────────────────────────────────────────────────

router.get('/calendar/ical/:firebaseUid.ics', async (req, res: Response, next: NextFunction) => {
  try {
    const { firebaseUid } = req.params;

    // Look up the user by Firebase UID
    const user = await prisma.user.findUnique({
      where: { firebaseUid },
      select: {
        id: true,
        email: true,
        profile: true,
        gymId: true,
        gym: { select: { name: true, address: true } },
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const now = new Date();
    const lookback = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000); // 30 days back
    const future = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);  // 90 days forward

    const location = user.gym?.address ?? user.gym?.name ?? undefined;
    const vevents: string[] = [];

    // 1) Calendar Events (appointments, classes)
    const events = await prisma.calendarEvent.findMany({
      where: {
        startTime: { gte: lookback, lte: future },
        bookings: { some: { userId: user.id } },
      },
      include: {
        bookings: { where: { userId: user.id } },
      },
      orderBy: { startTime: 'asc' },
    });

    for (const event of events) {
      const descriptionParts: string[] = [];
      if (event.description) descriptionParts.push(event.description);
      if (event.eventType === 'CLASS' && event.maxAttendees) {
        descriptionParts.push(`Class — up to ${event.maxAttendees} attendees`);
      }

      vevents.push(generateEvent({
        uid: `event-${event.id}`,
        startTime: event.startTime,
        endTime: event.endTime,
        summary: event.title,
        description: descriptionParts.join('\n') || undefined,
        location: event.location ?? location,
      }));
    }

    // 2) Workout Sessions (completed or scheduled workouts)
    const sessions = await prisma.workoutSession.findMany({
      where: {
        userId: user.id,
        date: { gte: lookback, lte: future },
      },
      include: {
        plan: { select: { name: true, exercises: true } },
      },
      orderBy: { date: 'asc' },
    });

    for (const session of sessions) {
      const durationMin = session.duration ?? 60;
      const startTime = session.date;
      const endTime = new Date(startTime.getTime() + durationMin * 60 * 1000);

      const exerciseList = (session.plan?.exercises as any[])?.map((ex: any) => `• ${ex.name}${ex.sets ? ` — ${ex.sets} sets x ${ex.reps ?? '?'} reps` : ''}`).join('\n') || '';

      const descriptionParts: string[] = [];
      descriptionParts.push(session.plan?.name ? `Plan: ${session.plan.name}` : 'Workout');
      if (exerciseList) descriptionParts.push(exerciseList);
      if (session.notes) descriptionParts.push(`Notes: ${session.notes}`);
      if (session.rpe) descriptionParts.push(`RPE: ${session.rpe}/10`);
      if (session.completedAt) descriptionParts.push(`Completed: ${session.completedAt.toISOString()}`);

      vevents.push(generateEvent({
        uid: `session-${session.id}`,
        startTime,
        endTime,
        summary: session.plan?.name ?? 'Workout Session',
        description: descriptionParts.join('\n'),
        location,
      }));
    }

    // 3) Workout Plans — generate scheduled events from plan schedule
    const plans = await prisma.workoutPlan.findMany({
      where: { userId: user.id },
    });

    for (const plan of plans) {
      const schedule = plan.schedule as any;
      if (!schedule?.days || !Array.isArray(schedule.days)) continue;

      const durationWeeks: number = schedule.durationWeeks ?? 4;
      const planStart = new Date(plan.generatedAt);
      const planEndDate = new Date(planStart.getTime() + durationWeeks * 7 * 24 * 60 * 60 * 1000);

      for (let week = 0; week < durationWeeks; week++) {
        for (const day of schedule.days) {
          const dayOfWeek = day.dayOfWeek; // 0=Sun, 1=Mon, etc.
          if (dayOfWeek === undefined) continue;

          const eventDate = new Date(planStart);
          const currentDay = eventDate.getDay();
          let daysUntil = dayOfWeek - currentDay + (week * 7);
          if (daysUntil < 0) daysUntil += 7;

          eventDate.setDate(eventDate.getDate() + daysUntil);
          eventDate.setHours(7, 0, 0, 0); // Default to 7 AM

          if (eventDate < lookback || eventDate > future || eventDate > planEndDate) continue;

          const workoutNames = (day.workouts as string[] | undefined)?.join(', ') || 'Scheduled Workout';
          const exerciseNames = (plan.exercises as any[])?.map((e: any) => e.name).join('\n') || '';

          vevents.push(generateEvent({
            uid: `plan-${plan.id}-w${week}-d${dayOfWeek}`,
            startTime: eventDate,
            endTime: new Date(eventDate.getTime() + 60 * 60 * 1000), // 1 hour default
            summary: `${plan.name}: ${workoutNames}`,
            description: exerciseNames || plan.description || undefined,
            location,
          }));
        }
      }
    }

    // Build the full iCal feed
    const icalBody = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Pensacola.Fit//Calendar//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      `X-WR-CALNAME:Pensacola.Fit - ${(user.profile as any)?.name ?? user.email}`,
      `X-WR-CALDESC:Fitness schedule for ${user.email}`,
      `X-WR-TIMEZONE:America/Chicago`,
      ...vevents,
      'END:VCALENDAR',
    ].join('\r\n');

    // Set appropriate headers for iCal
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="pensacola-fit-${firebaseUid}.ics"`);
    res.setHeader('Cache-Control', 'no-cache, must-revalidate');
    res.send(icalBody);

    logger.info({ firebaseUid, eventCount: vevents.length }, 'iCal feed generated');
  } catch (error) {
    next(error);
  }
});

export default router;
