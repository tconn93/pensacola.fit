/**
 * Port for AI workout plan generation (external service abstraction).
 * Input from saga payload.
 */
import type { Profile } from '../../../../domain/types.js';
import type { WorkoutPlan } from '../entities/WorkoutPlan.js';

export interface GenerateInput {
  userId: string;
  profile: Profile;
}

export interface PlanGeneratorPort {
  generate(input: GenerateInput): Promise<WorkoutPlan>;
}
