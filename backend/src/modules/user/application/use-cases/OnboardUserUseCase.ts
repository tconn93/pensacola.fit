/**
 * Application use case: Onboard user with profile, triggers async plan generation via outbox saga.
 * 
 * Hexagonal: Calls domain ports (no infra deps).
 * Validation: Zod input schema.
 * Transactional: Atomic profile save + outbox publish.
 * 
 * SOLID: SRP (onboarding only), DIP (ports injected).
 * Returns outboxEventId for queue publish (ADR-005).
 */

import { z } from 'zod';
import type { PrismaClient } from '@prisma/client';
import type { UserRepositoryPort } from '../../domain/ports/UserRepositoryPort';
import type { OutboxRepositoryPort, OutboxEventPayload } from '../../../../domain/ports/OutboxRepositoryPort';
import type { Profile } from '../../../../domain/types.js';

const OnboardInputSchema = z.object({
  profile: z.object({
    name: z.string().min(1).max(100),
    age: z.number().int().min(13).max(120),
    weightKg: z.number().min(30).max(635),
    heightCm: z.number().min(100).max(250),
    goals: z.array(z.string().min(1).max(50)).min(1).max(10),
    fitnessLevel: z.enum(['beginner', 'intermediate', 'advanced']),
    preferences: z.record(z.unknown()).optional().default({}),
  }),
}).refine((data) => data.profile.name.trim().length > 0, {
  message: 'Name cannot be empty',
}).transform((data): { profile: Profile } => ({
  profile: data.profile as Profile,
}));

interface OnboardResult {
  success: true;
  outboxEventId: string;
  plansStatus: 'generating';
  userId: string;
}

export class OnboardUserUseCase {
  constructor(
    private readonly userRepo: UserRepositoryPort,
    private readonly outboxRepo: OutboxRepositoryPort,
    private readonly prisma: PrismaClient // Tx orchestration
  ) {}

  async execute(userId: string, profileInput: unknown): Promise<OnboardResult> {
    const validated = OnboardInputSchema.parse({ profile: profileInput });
    const profile: Profile = validated.profile;

    const outboxEventId = await this.prisma.$transaction(async (tx): Promise<string> => {
      // Save profile
      await this.userRepo.saveProfile(userId, profile, tx);

      // Publish saga event (slim payload)
      const event: OutboxEventPayload = {
        aggregateId: userId,
        type: 'GENERATE_WORKOUT',
        payload: { profile } as any,
      };
      return await this.outboxRepo.save(event, tx);
    });

    return {
      success: true,
      outboxEventId,
      plansStatus: 'generating',
      userId,
    };
  }
}
