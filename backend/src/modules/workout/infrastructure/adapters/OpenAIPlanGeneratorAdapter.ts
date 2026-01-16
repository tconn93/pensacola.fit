/**
 * OpenAI adapter for PlanGeneratorPort (ADR-003).
 * Prompts GPT for personalized plan JSON.
 * Parses response, generates ID, sets userId.
 * 
 * Observability: Log prompt/response (Phase 3 OTEL).
 * Cost: gpt-4o-mini ~$0.15/1M tokens.
 */
import OpenAI from 'openai';
import crypto from 'node:crypto';
import type { PlanGeneratorPort, GenerateInput } from '../../domain/ports/PlanGeneratorPort.js';
import type { WorkoutPlan } from '../../domain/entities/WorkoutPlan.js';

export class OpenAIPlanGeneratorAdapter implements PlanGeneratorPort {
  constructor(private openai: OpenAI) {}

  async generate(input: GenerateInput): Promise<WorkoutPlan> {
    const { userId, profile } = input;

    const systemPrompt = `You are a certified personal trainer with 10+ years experience. Create safe, effective, personalized workout plans.

IMPORTANT: Respond ONLY with valid JSON matching EXACTLY this structure. No explanations, no markdown, no extra text.

{
  "name": "Catchy plan name e.g. 'Beginner Burner 4 Weeks'",
  "description": "1-2 sentence overview of focus and benefits",
  "exercises": [
    {
      "name": "Barbell Bench Press",
      "sets": 4,
      "reps": "8-12",
      "restSeconds": 90,
      "videoUrl": "https://www.youtube.com/watch?v=example (optional)"
    }
  ],
  "schedule": {
    "durationWeeks": 4,
    "days": [
      {
        "dayOfWeek": 1, // Monday = 1, Sunday = 0, Saturday = 6
        "workouts": [ "Barbell Bench Press", "Dumbbell Rows" ] // EXACT names from exercises array
      }
    ]
  }
}

Guidelines:
- 4-8 exercises total (full body or split).
- 3-5 workout days/week.
- Beginner: machines/bodyweight, higher reps.
- Intermediate: free weights, moderate.
- Advanced: heavy compounds, low reps.
- Duration 4 weeks.
- Rest 60-120s.
- Realistic video suggestions.
- Goals priority: ${profile.goals.slice(0,2).join(', ')}.
- Safe for age ${profile.age}.`;

    const userPrompt = `
Profile:
- Name: ${profile.name}
- Age: ${profile.age}
- Weight: ${profile.weightKg}kg
- Height: ${profile.heightCm}cm
- Level: ${profile.fitnessLevel}
- Goals: ${profile.goals.join(', ')}
- Preferences: ${JSON.stringify(profile.preferences || {})}

Generate the plan.`;

    const completion = await this.openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.5,
      max_tokens: 1500,
      response_format: { type: 'json_object' } as const,
    });

    const content = completion.choices[0]?.message?.content?.trim();

    if (!content) {
      throw new Error('No content from OpenAI');
    }

    let planJson: any;
    try {
      planJson = JSON.parse(content);
    } catch (e) {
      throw new Error(`Invalid JSON from OpenAI: ${content.slice(0, 200)}`);
    }

    // Type-safe cast (add Zod Phase 2.3)
    const plan: WorkoutPlan = {
      id: crypto.randomUUID(),
      userId,
      name: planJson.name,
      description: planJson.description,
      exercises: planJson.exercises,
      schedule: planJson.schedule,
    };

    return plan;
  }
}
