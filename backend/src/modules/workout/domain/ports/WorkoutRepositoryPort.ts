/**
 * Repository port for WorkoutPlan CRUD (domain → infra abstraction).
 * Transactional save for saga consistency.
 */
import type { WorkoutPlan } from '../entities/WorkoutPlan.js';

export interface WorkoutRepositoryPort {
  /**
   * Save generated plan (idempotent, tx-safe).
   */
  save(plan: WorkoutPlan, tx?: unknown): Promise<void>;

  /**
   * List user's plans.
   */
  findByUserId(userId: string): Promise<WorkoutPlan[]>;

  /**
   * Get single plan.
   */
  findById(id: string): Promise<WorkoutPlan | null>;
}
