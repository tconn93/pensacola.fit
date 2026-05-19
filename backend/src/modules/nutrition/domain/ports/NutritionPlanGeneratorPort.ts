/**
 * Port for AI nutrition plan generation (external service abstraction).
 * Includes grocery list and morning prep guide generation (ADR-011).
 */
import type { Profile } from '../../../../domain/types.js';
import type { MealPlan, GroceryList, MorningPrepGuide } from '../../../../domain/types.js';
import type { AIModelConfig } from '../../../../infrastructure/ai-provider.js';

export interface GenerateInput {
  userId: string;
  profile: Profile;
  /** Optional per-request provider/model override (coach preference). */
  aiConfig?: AIModelConfig;
}

export interface NutritionPlanGeneratorPort {
  /** Generate a full meal plan from a client profile. */
  generate(input: GenerateInput): Promise<MealPlan>;

  /** Generate a categorized grocery shopping list from a completed meal plan. */
  generateGroceryList(mealPlan: MealPlan, aiConfig?: AIModelConfig): Promise<GroceryList>;

  /** Generate morning prep tasks for each dinner in a completed meal plan. */
  generateMorningPrep(mealPlan: MealPlan, aiConfig?: AIModelConfig): Promise<MorningPrepGuide>;
}
