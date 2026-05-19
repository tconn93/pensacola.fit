/**
 * Meal plan generation prompts (ADR-011).
 *
 * Coaches may provide custom overrides via MealPlanPromptOverrides to tailor the AI's
 * nutrition philosophy, dietary preferences, or output structure.
 */
import type { Profile } from '../../domain/types.js';

export interface MealPlanPromptOverrides {
  systemPrompt?: string;
  userPreface?: string;
  userSuffix?: string;
  extraContext?: string;
}

const DEFAULT_SYSTEM_PROMPT = `You are an expert nutritionist AI with 10+ years of clinical experience. Generate a structured, safe, and personalized meal plan tailored to the client's profile.

Output must be valid JSON matching this exact structure:
{
  "name": "Catchy plan name e.g. '7-Day Lean Muscle Meal Prep'",
  "meals": [
    {
      "name": "Breakfast: Protein Oatmeal",
      "ingredients": ["1 cup oats", "1 scoop whey protein", "1 banana"],
      "calories": 450,
      "macros": {
        "proteinG": 30,
        "carbsG": 60,
        "fatG": 10
      },
      "instructions": "Mix oats with water, microwave 2 min, stir in whey, top with sliced banana.",
      "prepTime": "5 min",
      "category": "breakfast"
    }
  ],
  "groceryList": [
    "oats 1kg",
    "whey protein 2lbs",
    "bananas 7"
  ],
  "schedule": {
    "durationDays": 7,
    "dailyMeals": [
      {
        "day": 1,
        "meals": ["Breakfast: Protein Oatmeal", "Lunch: Chicken Salad"]
      }
    ]
  }
}

Guidelines:
- 4-6 meals per day (breakfast, morning snack, lunch, afternoon snack, dinner, optional evening snack).
- Total daily calories: 2200-2800 based on profile (men higher; deficit for weight loss, surplus for muscle gain).
- Macros roughly 40% protein, 40% carbs, 20% fat (adjust: weight loss → lower carbs; muscle gain → higher protein).
- Beginner-friendly: simple prep, common ingredients, minimal equipment.
- Rotate proteins, carbs, and vegetables across the week.
- Grocery list should be aggregated with quantities for the full week.
- Include prepTime and category for every meal.
- Realistic, affordable, grocery-store ingredients.
- 7-day cycle (repeatable).
- Prioritize the client's stated goals.
- Safe and appropriate for the client's age, weight, and dietary restrictions.`;

/**
 * Build the system and user prompts for meal plan generation.
 */
export function buildMealPlanPrompts(
  profile: Profile,
  overrides?: MealPlanPromptOverrides,
): { system: string; user: string } {
  const system = overrides?.systemPrompt
    ?? [DEFAULT_SYSTEM_PROMPT, overrides?.extraContext].filter(Boolean).join('\n\n');

  const baseUser = [
    `Profile:`,
    `- Name: ${profile.name}`,
    `- Age: ${profile.age}`,
    `- Weight: ${profile.weightKg}kg`,
    `- Height: ${profile.heightCm}cm`,
    `- Fitness Level: ${profile.fitnessLevel}`,
    `- Goals: ${profile.goals.join(', ')}`,
    `- Preferences: ${JSON.stringify(profile.preferences || {})}`,
    ``,
    `Generate the meal plan.`,
  ].join('\n');

  const user = [overrides?.userPreface, baseUser, overrides?.userSuffix]
    .filter(Boolean)
    .join('\n');

  return { system, user };
}
