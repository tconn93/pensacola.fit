/** 
 * Domain types for Pensacola.Fit.
 * Pure TypeScript interfaces defining core entities, value objects, and enums.
 * Used across domain layer (use cases, entities) independent of infrastructure (Prisma, etc.).
 * Enforces type safety, immutability (readonly), and documentation.
 * 
 * Follows SOLID: Single Responsibility (one file for all shared domain types).
 * 
 * Usage:
 * - In use cases: function createWorkoutPlan(plan: WorkoutPlan): Result<WorkoutPlan, Error>
 * - Validation: Pair with Zod schemas in adapters/validators/
 * - Prisma: Map Json fields to these types via custom transformers if needed.
 */

export type FitnessLevel = 'beginner' | 'intermediate' | 'advanced';

/**
 * User profile value object.
 * Extracted from Prisma User.profile Json.
 */
export interface Profile {
  readonly name: string;
  readonly age: number;           // years
  readonly weightKg: number;      // current weight
  readonly heightCm: number;      // height
  readonly goals: readonly string[]; // e.g., ['loseWeight', 'buildMuscle']
  readonly fitnessLevel: FitnessLevel;
  readonly preferences?: Record<string, unknown>; // flexible user prefs
}

/**
 * Single exercise definition.
 */
export interface Exercise {
  readonly name: string;
  readonly sets: number;
  readonly reps: string;          // e.g., '8-12', '45s'
  readonly restSeconds: number;
  readonly videoUrl?: string;     // YouTube/S3 embed
}

/**
 * Workout day schedule.
 */
export interface WorkoutDay {
  readonly dayOfWeek: number;     // 0=Sunday .. 6=Saturday
  readonly workouts: readonly string[]; // exercise names (match Exercise.name)
}

/**
 * Workout schedule.
 */
export interface WorkoutSchedule {
  readonly durationWeeks: number;
  readonly days: readonly WorkoutDay[];
}

/**
 * Workout plan entity.
 */
export interface WorkoutPlan {
  readonly id: string;
  readonly userId: string;
  readonly name: string;
  readonly description?: string;
  readonly exercises: readonly Exercise[];
  readonly schedule: WorkoutSchedule;
}

/**
 * Completion log for one exercise in a session.
 */
export interface CompletedExercise {
  readonly exerciseIndex: number; // index in plan.exercises
  readonly setsCompleted: readonly {
    readonly repsAchieved: number;
    readonly weightKg?: number;
  }[];
}

/**
 * Workout session entity (immutable log).
 */
export interface WorkoutSession {
  readonly id: string;
  readonly planId: string;
  readonly userId: string;
  readonly date: Date;
  readonly completedExercises: readonly CompletedExercise[];
  readonly durationMinutes?: number;
  readonly photos: readonly string[]; // S3 URLs (progress pics)
  readonly notes?: string;
}

/**
 * Single meal definition.
 */
export interface Meal {
  readonly name: string;
  readonly ingredients: readonly string[];
  readonly calories: number;
  readonly macros: {
    readonly proteinG: number;
    readonly carbsG: number;
    readonly fatG: number;
  };
  readonly instructions?: string;
}

/**
 * Meal schedule day.
 */
export interface MealDay {
  readonly day: number;           // 1-based
  readonly meals: readonly string[]; // meal names or indices
}

/**
 * Meal schedule.
 */
export interface MealSchedule {
  readonly durationDays: number;
  readonly dailyMeals: readonly MealDay[];
}

/**
 * Meal plan entity.
 */
export interface MealPlan {
  readonly id: string;
  readonly userId: string;
  readonly name: string;
  readonly meals: readonly Meal[];
  readonly groceryList: readonly string[]; // aggregated unique ingredients w/ qty?
  readonly schedule: MealSchedule;
}

/**
 * Progress measurement site.
 */
export type MeasurementSite = 'chest' | 'waist' | 'hips' | 'arms' | 'thighs' | 'calves';

/**
 * Body measurements.
 */
export interface Measurements {
  readonly [key in MeasurementSite]?: number; // cm
}

/**
 * Progress log entry.
 */
export interface ProgressEntry {
  readonly date: Date;
  readonly weightKg?: number;
  readonly bodyFatPct?: number;
  readonly measurements?: Measurements;
  readonly photos: readonly string[]; // before/after S3
  readonly notes?: string;
}

/**
 * Core User entity (domain projection).
 */
export interface User {
  readonly id: string;
  readonly firebaseUid?: string;
  readonly email: string;
  readonly profile: Profile;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

// Enums for goals (common values; profile.goals can extend)
export const commonGoals = [
  'loseWeight',
  'gainMuscle',
  'improveEndurance',
  'buildStrength',
  'toneBody',
  'generalFitness'
] as const;
export type CommonGoal = typeof commonGoals[number];
