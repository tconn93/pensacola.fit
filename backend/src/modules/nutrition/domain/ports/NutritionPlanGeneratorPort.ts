/**
 * Port for AI nutrition plan generation (external service abstraction).
 * Input from saga payload.
 */
import type { Profile } from '../../../../domain/types.js';
import type { MealPlan } from '../entities/MealPlan.js';

export interface GenerateInput {
  userId: string;
  profile: Profile;
}

export interface NutritionPlanGeneratorPort {
  generate(input: GenerateInput): Promise<MealPlan>;
}
