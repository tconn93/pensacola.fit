/**
 * FCM Push Notification Service.
 * Thin wrapper around firebase-admin messaging.
 * PUSH_NOTIFY env var checked at call time (not startup) so it can be toggled live.
 */
import admin from 'firebase-admin';
import type { Message, MulticastMessage } from 'firebase-admin/messaging';
import pino from 'pino';

const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

export function isPushEnabled(): boolean {
  return process.env.PUSH_NOTIFY === 'true';
}

/**
 * Send a push notification to a single device token.
 * Returns true if successfully sent, false if skipped (disabled) or failed.
 */
export async function sendPush(
  token: string,
  payload: { title: string; body: string; data?: Record<string, string> },
): Promise<boolean> {
  if (!isPushEnabled()) {
    logger.debug({ token: token.slice(0, 12) }, 'Push skipped (PUSH_NOTIFY not enabled)');
    return false;
  }

  try {
    const message: Message = {
      token,
      notification: { title: payload.title, body: payload.body },
      data: payload.data,
      android: { priority: 'high' },
      apns: {
        payload: {
          aps: {
            alert: { title: payload.title, body: payload.body },
            sound: 'default',
          },
        },
      },
    };

    const messageId = await admin.messaging().send(message);
    logger.info({ token: token.slice(0, 12), messageId }, 'Push sent');
    return true;
  } catch (error: any) {
    const code = error?.code || error?.errorInfo?.code || '';
    if (code === 'messaging/registration-token-not-registered') {
      logger.warn({ token: token.slice(0, 12) }, 'Token not registered, cleaning up');
      await cleanupInvalidToken(token);
    } else if (code === 'messaging/invalid-argument') {
      logger.warn({ token: token.slice(0, 12), err: error }, 'Invalid push token');
      await cleanupInvalidToken(token);
    } else {
      logger.error({ token: token.slice(0, 12), err: error }, 'Failed to send push');
    }
    return false;
  }
}

/**
 * Send a push notification to multiple device tokens.
 * Returns the count of successfully sent and failed messages.
 */
export async function sendMulticast(
  tokens: string[],
  payload: { title: string; body: string; data?: Record<string, string> },
): Promise<{ sent: number; failed: number }> {
  if (!isPushEnabled()) {
    logger.info({ tokenCount: tokens.length, title: payload.title }, 'Multicast skipped (PUSH_NOTIFY not enabled)');
    return { sent: 0, failed: tokens.length };
  }

  if (tokens.length === 0) {
    return { sent: 0, failed: 0 };
  }

  try {
    const message: MulticastMessage = {
      tokens,
      notification: { title: payload.title, body: payload.body },
      data: payload.data,
      android: { priority: 'high' },
      apns: {
        payload: {
          aps: {
            alert: { title: payload.title, body: payload.body },
            sound: 'default',
          },
        },
      },
    };

    const response = await admin.messaging().sendEachForMulticast(message);
    logger.info(
      { sent: response.successCount, failed: response.failureCount, title: payload.title },
      'Multicast push sent',
    );

    // Clean up invalid tokens
    const cleanupPromises: Promise<void>[] = [];
    for (let i = 0; i < response.responses.length; i++) {
      const resp = response.responses[i];
      if (!resp.success && resp.error) {
        const code = resp.error.code || '';
        if (
          code === 'messaging/registration-token-not-registered' ||
          code === 'messaging/invalid-argument'
        ) {
          cleanupPromises.push(cleanupInvalidToken(tokens[i]));
        }
      }
    }
    await Promise.allSettled(cleanupPromises);

    return { sent: response.successCount, failed: response.failureCount };
  } catch (error: any) {
    logger.error({ err: error, tokenCount: tokens.length }, 'Multicast push failed');
    return { sent: 0, failed: tokens.length };
  }
}

/**
 * Clean up invalid token by marking it inactive in the database.
 * Uses a lazy import to avoid circular dependencies — this module does not
 * own the Prisma client, so we import it dynamically from the notification module.
 */
async function cleanupInvalidToken(token: string): Promise<void> {
  try {
    const { PrismaClient } = await import('@prisma/client');
    const prisma = new PrismaClient();
    await prisma.pushToken.updateMany({
      where: { token },
      data: { isActive: false },
    });
    logger.info({ token: token.slice(0, 12) }, 'Invalid push token cleaned up');
  } catch (err: any) {
    logger.error({ err, token: token.slice(0, 12) }, 'Failed to clean up invalid token');
  }
}
