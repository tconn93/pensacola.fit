/**
 * Domain types for Pensacola.Fit — GO-LIVE.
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

// ──────────────────────────────────────────────
// USER & PROFILE (existing, extended)
// ──────────────────────────────────────────────

/**
 * User profile value object.
 * Extracted from Prisma User.profile Json.
 */
export interface Profile {
  readonly name: string;
  readonly age: number; // years
  readonly weightKg: number; // current weight
  readonly heightCm: number; // height
  readonly goals: readonly string[]; // e.g., ['loseWeight', 'buildMuscle']
  readonly fitnessLevel: FitnessLevel;
  readonly preferences?: Record<string, unknown>; // flexible user prefs
}

/**
 * Core User entity (domain projection).
 */
export interface User {
  readonly id: string;
  readonly firebaseUid?: string;
  readonly email: string;
  readonly profile: Profile;
  readonly role?: Role;
  readonly tags?: readonly string[];
  readonly isActive?: boolean;
  readonly gymId?: string;
  readonly teamId?: string;
  readonly coachId?: string;
  readonly ownedGymId?: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

// ──────────────────────────────────────────────
// WORKOUTS (existing, extended)
// ──────────────────────────────────────────────

/**
 * Single exercise definition within a workout plan.
 */
export interface Exercise {
  readonly name: string;
  readonly sets: number;
  readonly reps: string; // e.g., '8-12', '45s'
  readonly restSeconds: number;
  readonly videoUrl?: string; // YouTube/S3 embed
}

/**
 * Workout day schedule.
 */
export interface WorkoutDay {
  readonly dayOfWeek: number; // 0=Sunday .. 6=Saturday
  readonly workouts: readonly string[]; // exercise names (match Exercise.name)
}

/**
 * Training phase / block for periodization.
 */
export interface Phase {
  readonly name: string; // e.g. "Hypertrophy", "Strength", "Peaking"
  readonly weekStart: number; // 1-indexed week number
  readonly weekEnd: number;
  readonly focus: string; // e.g. "Volume accumulation", "Heavy triples"
  readonly deload: boolean;
}

/**
 * Workout schedule.
 */
export interface WorkoutSchedule {
  readonly durationWeeks: number;
  readonly days: readonly WorkoutDay[];
  readonly phases?: readonly Phase[];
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
  readonly coachId?: string;
  readonly status: PlanStatus;
  readonly isTemplate?: boolean;
  readonly generatedAt?: Date;
  readonly updatedAt?: Date;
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
  readonly rpe?: number; // 1-10 Rate of Perceived Exertion
  readonly completedAt?: Date;
  readonly createdAt?: Date;
  readonly updatedAt?: Date;
}

// ──────────────────────────────────────────────
// NUTRITION (existing, extended)
// ──────────────────────────────────────────────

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
  readonly day: number; // 1-based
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
  readonly coachId?: string;
  readonly status: PlanStatus;
  readonly isTemplate?: boolean;
  readonly generatedAt?: Date;
  readonly updatedAt?: Date;
}

/**
 * Single item in a categorized grocery list.
 */
export interface GroceryItem {
  readonly name: string;
  readonly quantity: string;
  readonly estimatedCost?: number;
  readonly healthySwap?: string;
}

/**
 * A category of grocery items.
 */
export interface GroceryCategory {
  readonly name: string;
  readonly items: readonly GroceryItem[];
}

/**
 * Categorized grocery shopping list generated from a meal plan.
 */
export interface GroceryList {
  readonly categories: readonly GroceryCategory[];
  readonly totalEstimatedCost?: number;
  readonly tips?: readonly string[];
}

/**
 * A single morning prep task for a meal.
 */
export interface PrepTask {
  readonly mealName: string;
  readonly task: string;
  readonly estimatedMinutes: number;
}

/**
 * All prep tasks for a single day.
 */
export interface DailyPrep {
  readonly day: number;
  readonly date?: string;
  readonly tasks: readonly PrepTask[];
}

/**
 * Morning prep guide — daily quick-prep tasks for each dinner recipe.
 */
export interface MorningPrepGuide {
  readonly dailyPrep: readonly DailyPrep[];
}

// ──────────────────────────────────────────────
// PROGRESS (existing, extended)
// ──────────────────────────────────────────────

/**
 * Progress measurement site.
 */
export type MeasurementSite = 'chest' | 'waist' | 'hips' | 'arms' | 'thighs' | 'calves';

/**
 * Body measurements.
 */
export type Measurements = {
  readonly [key in MeasurementSite]?: number; // cm
}

/**
 * Progress log entry.
 */
export interface ProgressEntry {
  readonly id?: string;
  readonly userId?: string;
  readonly date: Date;
  readonly weightKg?: number;
  readonly bodyFatPct?: number;
  readonly measurements?: Measurements;
  readonly photos: readonly string[]; // before/after S3
  readonly notes?: string;
  readonly createdAt?: Date;
}

// Enums for goals (common values; profile.goals can extend)
export const commonGoals = [
  'loseWeight',
  'gainMuscle',
  'improveEndurance',
  'buildStrength',
  'toneBody',
  'generalFitness',
] as const;
export type CommonGoal = (typeof commonGoals)[number];

// ══════════════════════════════════════════════
// GO-LIVE ADDITIONS BELOW
// ══════════════════════════════════════════════

// ──────────────────────────────────────────────
// ENUMS
// ──────────────────────────────────────────────

export type Role = 'COACH' | 'CLIENT' | 'ADMIN';

export type BrandingTier = 'PRO' | 'STUDIO';

export type HabitCategory = 'WATER' | 'STEPS' | 'SLEEP' | 'MINDFULNESS' | 'CUSTOM';

export type Difficulty = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';

export type ChallengeType = 'LEADERBOARD' | 'THRESHOLD';

export type IntegrationProvider =
  | 'APPLE_HEALTH'
  | 'GOOGLE_FIT'
  | 'GARMIN'
  | 'FITBIT'
  | 'WITHINGS'
  | 'MYFITNESSPAL'
  | 'ZAPIER';

export type SubscriptionStatus =
  | 'ACTIVE'
  | 'PAST_DUE'
  | 'CANCELED'
  | 'TRIALING'
  | 'INCOMPLETE'
  | 'INCOMPLETE_EXPIRED'
  | 'UNPAID'
  | 'PAUSED';

export type PaymentStatus =
  | 'SUCCEEDED'
  | 'PENDING'
  | 'FAILED'
  | 'REFUNDED'
  | 'PARTIALLY_REFUNDED';

export type ProductType = 'PACKAGE' | 'MEMBERSHIP' | 'SESSION' | 'DIGITAL';

export type EventType = 'WORKOUT' | 'APPOINTMENT' | 'CLASS';

export type MessageType = 'TEXT' | 'VOICE_NOTE' | 'IMAGE' | 'FILE';

export type PlanStatus = 'DRAFT' | 'REVIEW' | 'PUBLISHED';

export type OutboxStatus = 'PENDING' | 'PROCESSED' | 'FAILED';

// ──────────────────────────────────────────────
// GYM & TEAM
// ──────────────────────────────────────────────

export interface Gym {
  readonly id: string;
  readonly name: string;
  readonly address?: string;
  readonly phone?: string;
  readonly email?: string;
  readonly website?: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface Team {
  readonly id: string;
  readonly gymId: string;
  readonly name: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface CoachClient {
  readonly id: string;
  readonly coachId: string;
  readonly clientId: string;
  readonly status: 'active' | 'pending' | 'archived';
  readonly notes?: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

// ──────────────────────────────────────────────
// WHITE-LABEL BRANDING
// ──────────────────────────────────────────────

export interface BrandingConfig {
  readonly id: string;
  readonly gymId: string;
  readonly appName: string;
  readonly logoUrl?: string;
  readonly splashUrl?: string;
  readonly primaryColor: string;
  readonly secondaryColor: string;
  readonly accentColor: string;
  readonly welcomeVideoUrl?: string;
  readonly customBadges: readonly Record<string, unknown>[];
  readonly brandingTier: BrandingTier;
  readonly iosAppStoreUrl?: string;
  readonly androidAppStoreUrl?: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

// ──────────────────────────────────────────────
// EXERCISE LIBRARY
// ──────────────────────────────────────────────

/**
 * Exercise library entity (distinct from inline plan Exercise).
 * Represents a reusable exercise definition in the coach's exercise library.
 */
export interface ExerciseDefinition {
  readonly id: string;
  readonly name: string;
  readonly description?: string;
  readonly muscleGroups: readonly string[];
  readonly equipment: readonly string[];
  readonly videoUrl?: string;
  readonly instructions: readonly string[];
  readonly difficulty: Difficulty;
  readonly isCustom: boolean;
  readonly coachId?: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

// ──────────────────────────────────────────────
// NUTRITION TRACKING
// ──────────────────────────────────────────────

export interface FoodEntry {
  readonly id: string;
  readonly userId: string;
  readonly date: Date;
  readonly mealTime?: Date;
  readonly mealType?: string;
  readonly photoUrl?: string;
  readonly barcode?: string;
  readonly foodName: string;
  readonly brandName?: string;
  readonly servingQty?: number;
  readonly servingUnit?: string;
  readonly calories?: number;
  readonly macros?: {
    readonly proteinG: number;
    readonly carbsG: number;
    readonly fatG: number;
  };
  readonly vitaminA_IU?: number;
  readonly vitaminC_mg?: number;
  readonly vitaminD_IU?: number;
  readonly calcium_mg?: number;
  readonly iron_mg?: number;
  readonly potassium_mg?: number;
  readonly sodium_mg?: number;
  readonly fiber_g?: number;
  readonly sugar_g?: number;
  readonly saturatedFat_g?: number;
  readonly cholesterol_mg?: number;
  readonly usdaData?: Record<string, unknown>;
  readonly notes?: string;
  readonly createdAt: Date;
}

export interface DailyNutritionLog {
  readonly id: string;
  readonly userId: string;
  readonly date: Date;
  readonly targetCalories?: number;
  readonly targetMacros?: {
    readonly proteinG: number;
    readonly carbsG: number;
    readonly fatG: number;
  };
  readonly totalCalories?: number;
  readonly totalMacros?: {
    readonly proteinG: number;
    readonly carbsG: number;
    readonly fatG: number;
  };
  readonly totalFiber_g?: number;
  readonly totalSugar_g?: number;
  readonly totalSodium_mg?: number;
  readonly waterMl?: number;
  readonly notes?: string;
  readonly createdAt: Date;
}

/**
 * Database-stored grocery list entity.
 * Distinct from the domain GroceryList value object used in AI generation.
 */
export interface GroceryListEntity {
  readonly id: string;
  readonly userId: string;
  readonly mealPlanId?: string;
  readonly name: string;
  readonly items: readonly GroceryItemEntity[];
  readonly weekStart: Date;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface GroceryItemEntity {
  readonly name: string;
  readonly category: string;
  readonly quantity: number;
  readonly unit: string;
  readonly purchased: boolean;
  readonly healthySwap?: string;
}

/**
 * Database-stored meal prep task entity.
 * Distinct from the domain PrepTask value object used in AI generation.
 */
export interface MealPrepTaskEntity {
  readonly id: string;
  readonly userId: string;
  readonly mealPlanId?: string;
  readonly date: Date;
  readonly mealType: string;
  readonly tasks: readonly PrepTaskEntity[];
  readonly isComplete: boolean;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface PrepTaskEntity {
  readonly description: string;
  readonly timeOfDay: 'morning' | 'afternoon' | 'evening';
  readonly completed: boolean;
  readonly prepAdvice?: string;
}

// ──────────────────────────────────────────────
// HABITS & LIFESTYLE
// ──────────────────────────────────────────────

export interface Habit {
  readonly id: string;
  readonly name: string;
  readonly description?: string;
  readonly category: HabitCategory;
  readonly frequency: string;
  readonly targetValue: number;
  readonly unit: string;
  readonly isCustom: boolean;
  readonly coachId?: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface HabitAssignment {
  readonly id: string;
  readonly habitId: string;
  readonly coachId: string;
  readonly clientId: string;
  readonly activeFrom: Date;
  readonly activeUntil?: Date;
  readonly isActive: boolean;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface HabitLog {
  readonly id: string;
  readonly assignmentId: string;
  readonly userId: string;
  readonly date: Date;
  readonly value: number;
  readonly isComplete: boolean;
  readonly notes?: string;
  readonly createdAt: Date;
}

export interface HabitStreak {
  readonly id: string;
  readonly userId: string;
  readonly habitId: string;
  readonly currentStreak: number;
  readonly longestStreak: number;
  readonly lastLogDate?: Date;
  readonly updatedAt: Date;
}

// ──────────────────────────────────────────────
// MESSAGING
// ──────────────────────────────────────────────

export interface Conversation {
  readonly id: string;
  readonly title?: string;
  readonly isGroup: boolean;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface ConversationParticipant {
  readonly id: string;
  readonly conversationId: string;
  readonly userId: string;
  readonly lastReadAt?: Date;
  readonly isMuted: boolean;
  readonly joinedAt: Date;
}

export interface Message {
  readonly id: string;
  readonly conversationId: string;
  readonly senderId: string;
  readonly type: MessageType;
  readonly content?: string;
  readonly mediaUrl?: string;
  readonly metadata?: Record<string, unknown>;
  readonly isRead: boolean;
  readonly createdAt: Date;
}

// ──────────────────────────────────────────────
// PAYMENTS (STRIPE)
// ──────────────────────────────────────────────

export interface Product {
  readonly id: string;
  readonly stripeId: string;
  readonly name: string;
  readonly description?: string;
  readonly type: ProductType;
  readonly price: number;
  readonly currency: string;
  readonly interval?: string;
  readonly isActive: boolean;
  readonly metadata?: Record<string, unknown>;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface Subscription {
  readonly id: string;
  readonly userId: string;
  readonly productId: string;
  readonly stripeSubscriptionId: string;
  readonly status: SubscriptionStatus;
  readonly currentPeriodStart: Date;
  readonly currentPeriodEnd: Date;
  readonly cancelAtPeriodEnd: boolean;
  readonly canceledAt?: Date;
  readonly trialEnd?: Date;
  readonly metadata?: Record<string, unknown>;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface Payment {
  readonly id: string;
  readonly userId: string;
  readonly productId?: string;
  readonly stripePaymentId: string;
  readonly amount: number;
  readonly currency: string;
  readonly status: PaymentStatus;
  readonly description?: string;
  readonly metadata?: Record<string, unknown>;
  readonly createdAt: Date;
}

export interface PurchaseRecord {
  readonly id: string;
  readonly userId: string;
  readonly productId: string;
  readonly quantity: number;
  readonly amount: number;
  readonly createdAt: Date;
}

// ──────────────────────────────────────────────
// CALENDAR
// ──────────────────────────────────────────────

export interface CalendarEvent {
  readonly id: string;
  readonly coachId: string;
  readonly title: string;
  readonly description?: string;
  readonly eventType: EventType;
  readonly startTime: Date;
  readonly endTime: Date;
  readonly maxAttendees?: number;
  readonly location?: string;
  readonly isRecurring: boolean;
  readonly recurrenceRule?: string;
  readonly metadata?: Record<string, unknown>;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface EventBooking {
  readonly id: string;
  readonly eventId: string;
  readonly userId: string;
  readonly status: 'confirmed' | 'canceled' | 'waitlist';
  readonly notes?: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

// ──────────────────────────────────────────────
// CHALLENGES & COMMUNITY
// ──────────────────────────────────────────────

export interface Challenge {
  readonly id: string;
  readonly name: string;
  readonly description?: string;
  readonly type: ChallengeType;
  readonly metric: string;
  readonly targetValue?: number;
  readonly startDate: Date;
  readonly endDate: Date;
  readonly rules?: Record<string, unknown>;
  readonly isPublic: boolean;
  readonly createdBy: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface ChallengeParticipant {
  readonly id: string;
  readonly challengeId: string;
  readonly userId: string;
  readonly joinedAt: Date;
  readonly score: number;
  readonly rank?: number;
}

export interface ChallengeEntry {
  readonly id: string;
  readonly challengeId: string;
  readonly userId: string;
  readonly date: Date;
  readonly value: number;
  readonly proof?: string;
  readonly notes?: string;
  readonly createdAt: Date;
}

export interface CommunityGroup {
  readonly id: string;
  readonly name: string;
  readonly description?: string;
  readonly coverUrl?: string;
  readonly isPrivate: boolean;
  readonly createdBy: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface GroupMember {
  readonly id: string;
  readonly groupId: string;
  readonly userId: string;
  readonly role: 'admin' | 'moderator' | 'member';
  readonly joinedAt: Date;
}

export interface GroupPost {
  readonly id: string;
  readonly groupId: string;
  readonly authorId: string;
  readonly content: string;
  readonly mediaUrls: readonly string[];
  readonly isPinned: boolean;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

// ──────────────────────────────────────────────
// PROGRESS & CHECK-INS
// ──────────────────────────────────────────────

export interface CheckIn {
  readonly id: string;
  readonly clientId: string;
  readonly coachId: string;
  readonly date: Date;
  readonly weekStart: Date;
  readonly overallFeeling?: number;
  readonly energyLevel?: number;
  readonly sleepQuality?: number;
  readonly stressLevel?: number;
  readonly appetite?: number;
  readonly adherenceNotes?: string;
  readonly wins?: string;
  readonly struggles?: string;
  readonly coachNotes?: string;
  readonly isCompleted: boolean;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface WeeklyReport {
  readonly id: string;
  readonly clientId: string;
  readonly coachId: string;
  readonly weekStart: Date;
  readonly complianceRate?: number;
  readonly workoutsCompleted: number;
  readonly workoutsAssigned: number;
  readonly habitsCompleted: number;
  readonly habitsAssigned: number;
  readonly nutritionScore?: number;
  readonly weightChange?: number;
  readonly summary?: string;
  readonly coachFeedback?: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

// ──────────────────────────────────────────────
// INTEGRATIONS
// ──────────────────────────────────────────────

export interface Integration {
  readonly id: string;
  readonly userId: string;
  readonly provider: IntegrationProvider;
  readonly accessToken?: string;
  readonly refreshToken?: string;
  readonly tokenExpires?: Date;
  readonly providerUserId?: string;
  readonly settings?: Record<string, unknown>;
  readonly isActive: boolean;
  readonly lastSyncAt?: Date;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

// ──────────────────────────────────────────────
// PUSH NOTIFICATIONS
// ──────────────────────────────────────────────

export interface PushToken {
  readonly id: string;
  readonly userId: string;
  readonly token: string;
  readonly platform: 'ios' | 'android' | 'web';
  readonly isActive: boolean;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface NotificationLog {
  readonly id: string;
  readonly userId: string;
  readonly title: string;
  readonly body: string;
  readonly data?: Record<string, unknown>;
  readonly channel: string;
  readonly isRead: boolean;
  readonly sentAt: Date;
  readonly readAt?: Date;
}

// ──────────────────────────────────────────────
// OUTBOX
// ──────────────────────────────────────────────

export interface OutboxEvent {
  readonly id: string;
  readonly aggregateId: string;
  readonly type: string;
  readonly payload: Record<string, unknown>;
  readonly status: OutboxStatus;
  readonly attempts: number;
  readonly error?: string;
  readonly createdAt: Date;
  readonly processedAt?: Date;
}

// ──────────────────────────────────────────────
// RECIPES
// ──────────────────────────────────────────────

export interface RecipeIngredient {
  readonly foodEntryId?: string;
  readonly name: string;
  readonly quantity: number;
  readonly unit: string;
  readonly calories: number;
  readonly proteinG: number;
  readonly carbsG: number;
  readonly fatG: number;
  readonly fiberG?: number;
}

export interface Recipe {
  readonly id: string;
  readonly name: string;
  readonly description?: string;
  readonly ingredients: readonly RecipeIngredient[];
  readonly servings: number;
  readonly totalCalories: number;
  readonly totalProteinG: number;
  readonly totalCarbsG: number;
  readonly totalFatG: number;
  readonly instructions?: string;
  readonly isPublic: boolean;
  readonly coachId?: string;
  readonly userId: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

// ──────────────────────────────────────────────
// FASTING
// ──────────────────────────────────────────────

export interface FastingSession {
  readonly id: string;
  readonly userId: string;
  readonly startTime: Date;
  readonly endTime?: Date;
  readonly targetHours: number;
  readonly isActive: boolean;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

// ──────────────────────────────────────────────
// FOOD DATABASE
// ──────────────────────────────────────────────

export interface FoodItem {
  readonly id: string;
  readonly name: string;
  readonly brand?: string;
  readonly barcode?: string;
  readonly servingSize?: number;
  readonly servingUnit?: string;
  readonly calories?: number;
  readonly proteinG?: number;
  readonly carbsG?: number;
  readonly fatG?: number;
  readonly fiberG?: number;
  readonly sugarG?: number;
  readonly saturatedFat_g?: number;
  readonly cholesterol_mg?: number;
  readonly vitaminA_IU?: number;
  readonly vitaminC_mg?: number;
  readonly vitaminD_IU?: number;
  readonly calcium_mg?: number;
  readonly iron_mg?: number;
  readonly potassium_mg?: number;
  readonly sodium_mg?: number;
  readonly source?: string;
  readonly sourceId?: string;
  readonly isVerified: boolean;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}
