/**
 * Prisma implementation of UserRepositoryPort (infrastructure adapter).
 * Maps domain UserProfile ↔ Prisma Json.
 * Queries by firebaseUid (userId = Firebase UID).
 * Explicit select profile.
 * 
 * SOLID: Dependency Inversion (injected PrismaClient).
 * Performance: Select minimal fields.
 * Error Handling: Propagates Prisma errors (use case wraps).
 */

import { PrismaClient } from '@prisma/client';
import type { Prisma } from '@prisma/client';
import type { UserRepositoryPort } from '../../domain/ports/UserRepositoryPort';
import type { UserProfile } from '../../domain/entities/UserProfile';

export class PrismaUserAdapter implements UserRepositoryPort {
  constructor(private prisma: PrismaClient) {}

  async saveProfile(userId: string, profile: UserProfile, tx?: unknown): Promise<void> {
    const client = tx ? (tx as PrismaClient) : this.prisma;
    // Assumes user exists (created on signup); throws P2025 if not
    await client.user.update({
      where: { firebaseUid: userId },
      data: { profile: profile as unknown as Prisma.InputJsonValue },
    });
  }

  async getProfile(userId: string): Promise<UserProfile | null> {
    const user = await this.prisma.user.findUnique({
      where: { firebaseUid: userId },
      select: { profile: true },
    });
    if (!user?.profile) {
      return null;
    }
    // Type assertion: Json matches UserProfile shape (add Zod parse later)
    return user.profile as unknown as UserProfile;
  }
}
