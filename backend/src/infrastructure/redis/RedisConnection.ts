import { createClient } from 'redis';

/**
 * Redis client singleton for BullMQ + caching (TTL 7d).
 * Connects lazily; explicit connect() in server.ts.
 * Error events logged.
 */
export const redis = createClient({
  url: process.env.REDIS_URL!,
});

redis.on('error', (err) => {
  console.error('Redis Client Error:', err);
});

// Export type for type safety
export type RedisClient = typeof redis;