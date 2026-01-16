/**
 * Repository port for MealPlan CRUD (domain → infra abstraction).
 * Transactional save for saga consistency.
 */
import type { MealPlan } from '../entities/MealPlan.js';

export interface NutritionRepositoryPort {
  /**
   * Save generated plan (idempotent, tx-safe).
   */
  save(plan: MealPlan, tx?: unknown): Promise<void>;

  /**
   * List user's plans.
   */
  findByUserId(userId: string): Promise<MealPlan[]>;

  /**
   * Get single plan.
   */
  findById(id: string): Promise<MealPlan | null>;
}
