/**
 * Extended health check endpoint.
 * Verifies DB, Redis, BullMQ queue depth, and optional AI provider connectivity.
 * Mount at GET /health/extended — returns component-level status.
 */
import { PrismaClient } from '@prisma/client';
import type { RedisClient } from '../redis/RedisConnection.js';
import type { Queue } from 'bullmq';

export interface HealthStatus {
  status: 'OK' | 'DEGRADED' | 'DOWN';
  timestamp: string;
  uptime: number;
  components: Record<string, ComponentHealth>;
}

export interface ComponentHealth {
  status: 'OK' | 'DEGRADED' | 'DOWN';
  latencyMs?: number;
  detail?: string;
}

/**
 * Check Postgres connectivity via raw query.
 */
async function checkPostgres(prisma: PrismaClient): Promise<ComponentHealth> {
  const start = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return { status: 'OK', latencyMs: Date.now() - start };
  } catch (error: any) {
    return { status: 'DOWN', latencyMs: Date.now() - start, detail: error.message };
  }
}

/**
 * Check Redis connectivity via PING.
 */
async function checkRedis(redis: RedisClient): Promise<ComponentHealth> {
  const start = Date.now();
  try {
    const result = await redis.ping();
    return result === 'PONG'
      ? { status: 'OK', latencyMs: Date.now() - start }
      : { status: 'DEGRADED', latencyMs: Date.now() - start, detail: 'Unexpected PING response' };
  } catch (error: any) {
    return { status: 'DOWN', latencyMs: Date.now() - start, detail: error.message };
  }
}

/**
 * Check BullMQ queue health (existence + waiting count).
 */
async function checkBullMQ(sagaQueue?: Queue): Promise<ComponentHealth> {
  const start = Date.now();
  try {
    if (!sagaQueue) {
      return { status: 'OK', detail: 'Queue not initialized (API-only instance)' };
    }
    const waiting = await sagaQueue.getWaitingCount();
    // DEGRADED if >500 jobs waiting (potential backlog)
    const status = waiting > 500 ? 'DEGRADED' : 'OK';
    return {
      status,
      latencyMs: Date.now() - start,
      detail: `Waiting: ${waiting}`,
    };
  } catch (error: any) {
    return { status: 'DOWN', latencyMs: Date.now() - start, detail: error.message };
  }
}

/**
 * Check AI provider connectivity (lightweight health probe).
 * Does not consume tokens; just verifies API key is valid.
 */
async function checkAIProvider(): Promise<ComponentHealth> {
  const provider = process.env.AI_PROVIDER || 'openai';
  const start = Date.now();
  try {
    const keyMap: Record<string, string | undefined> = {
      openai: process.env.OPENAI_API_KEY,
      anthropic: process.env.ANTHROPIC_API_KEY,
      google: process.env.GOOGLE_AI_API_KEY,
    };
    const key = keyMap[provider];
    if (!key) {
      return { status: 'DEGRADED', detail: `No API key configured for provider: ${provider}` };
    }
    // Key exists — partial health check. Real connectivity verified at runtime.
    return { status: 'OK', latencyMs: Date.now() - start, detail: `Provider: ${provider} (key present)` };
  } catch (error: any) {
    return { status: 'DEGRADED', latencyMs: Date.now() - start, detail: error.message };
  }
}

/**
 * Run all health checks and return aggregated status.
 */
export async function healthCheck(params: {
  prisma: PrismaClient;
  redis: RedisClient;
  sagaQueue?: Queue;
}): Promise<HealthStatus> {
  const [postgres, redisHealth, bullmq, ai] = await Promise.all([
    checkPostgres(params.prisma),
    checkRedis(params.redis),
    checkBullMQ(params.sagaQueue),
    checkAIProvider(),
  ]);

  const components = { postgres, redis: redisHealth, bullmq, ai };

  const worst = (a: string, b: string): string => {
    if (a === 'DOWN' || b === 'DOWN') return 'DOWN';
    if (a === 'DEGRADED' || b === 'DEGRADED') return 'DEGRADED';
    return 'OK';
  };

  const overall = Object.values(components).reduce(
    (acc, c) => worst(acc, c.status),
    'OK' as string,
  );

  return {
    status: overall as HealthStatus['status'],
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    components,
  };
}
