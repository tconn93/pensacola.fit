import { Queue } from 'bullmq';

/**
 * BullMQ Saga queue (idempotent jobs: jobId = OutboxEvent.id).
 * Retries: 5 exponential backoff.
 * Prefix: 'fit' for Redis key namespace.
 * Connection via URL for compatibility.
 */
export const sagaQueue = new Queue('saga', {
  connection: {
    url: process.env.REDIS_URL!,
  },
  prefix: 'fit',
  defaultJobOptions: {
    removeOnComplete: 10,
    removeOnFail: 50,
    attempts: 5,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
  },
});
