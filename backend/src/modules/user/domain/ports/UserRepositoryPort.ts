/**
 * Repository port for User profile operations (Hexagonal: domain → infrastructure abstraction).
 * Implementations provided by adapters (e.g., Prisma).
 * Idempotent: Assumes user record exists (created via auth).
 *
 * Supports transactional execution: tx = Prisma.TransactionClient (passed from use case).
 */
import type { UserProfile } from '../entities/UserProfile';

export interface UserRepositoryPort {
  /**
   * Upsert user profile (transactional in use cases).
   * @param userId - Aggregate root ID
   * @param profile - Immutable profile (validated upstream)
   * @param tx - Optional transaction client (Prisma.TransactionClient)
   * @throws Prisma P2025 if user not found (use case handles)
   */
  saveProfile(userId: string, profile: UserProfile, tx?: unknown): Promise<void>;

  /**
   * Get user profile projection.
   * @param userId - User ID
   * @returns Profile or null (not found)
   */
  getProfile(userId: string): Promise<UserProfile | null>;
}
