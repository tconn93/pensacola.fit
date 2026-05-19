/**
 * Workout plan generation prompts (ADR-011).
 *
 * Coaches may provide custom overrides via WorkoutPromptOverrides to tailor the AI's
 * tone, focus areas, or output structure without touching adapter code.
 */
import type { Profile } from '../../domain/types.js';

export interface WorkoutPromptOverrides {
  /** Override the system prompt entirely (advanced). */
  systemPrompt?: string;
  /** Prepended to the generated user prompt for extra guidance. */
  userPreface?: string;
  /** Appended to the generated user prompt. */
  userSuffix?: string;
  /** Additional context injected into the system prompt after the core instructions. */
  extraContext?: string;
}

const DEFAULT_SYSTEM_PROMPT = `You are an expert fitness coach AI with 10+ years of certification experience. Generate a structured, safe, and effective workout plan tailored to the client's profile.

Output must be valid JSON matching this exact structure:
{
  "name": "Catchy plan name e.g. 'Beginner Burner 4 Weeks'",
  "description": "1-2 sentence overview of the plan's focus and benefits",
  "exercises": [
    {
      "name": "Barbell Bench Press",
      "sets": 4,
      "reps": "8-12",
      "restSeconds": 90,
      "videoUrl": "https://www.youtube.com/watch?v=example (optional)",
      "notes": "Keep elbows tucked (optional)"
    }
  ],
  "schedule": {
    "durationWeeks": 4,
    "days": [
      {
        "dayOfWeek": 1,
        "workouts": ["Barbell Bench Press", "Dumbbell Rows"]
      }
    ],
    "phases": [
      {
        "name": "Hypertrophy",
        "weekStart": 1,
        "weekEnd": 4,
        "focus": "Build muscle mass with moderate weight, higher volume",
        "deload": false
      }
    ]
  }
}

Guidelines:
- 4-8 exercises total (full-body or upper/lower split).
- 3-5 workout days per week.
- Beginner: machines/bodyweight, higher reps (12-15).
- Intermediate: free weights, moderate rep ranges (8-12).
- Advanced: heavy compounds, lower reps (4-8).
- Duration: 4 weeks.
- Rest between sets: 60-120 seconds.
- Use realistic, searchable exercise names.
- Include YouTube videoUrl suggestions when possible.
- Prioritize the client's stated goals above all else.
- Ensure all exercises are safe for the client's age and fitness level.
- For multi-phase programs, include "phases" in the schedule with clear week boundaries and focus areas. Use deload weeks strategically (every 4-6 weeks).`;

/**
 * Build the system and user prompts for workout plan generation.
 *
 * @param profile The client's fitness profile.
 * @param overrides Optional coach-customized prompt fragments.
 * @returns { system: string; user: string }
 */
export function buildWorkoutPrompts(
  profile: Profile,
  overrides?: WorkoutPromptOverrides,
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
    `Generate the workout plan.`,
  ].join('\n');

  const user = [overrides?.userPreface, baseUser, overrides?.userSuffix]
    .filter(Boolean)
    .join('\n');

  return { system, user };
}
