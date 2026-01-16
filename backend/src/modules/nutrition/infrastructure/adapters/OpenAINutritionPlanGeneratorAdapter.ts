/**
 * OpenAI adapter for NutritionPlanGeneratorPort (ADR-003).
 * Prompts GPT for personalized meal plan JSON.
 * Parses response, generates ID, sets userId.
 * 
 * Observability: Log prompt/response (Phase 3 OTEL).
 * Cost: gpt-4o-mini ~$0.15/1M tokens.
 */
import OpenAI from 'openai';
import crypto from 'node:crypto';
import type { NutritionPlanGeneratorPort, GenerateInput } from '../../domain/ports/NutritionPlanGeneratorPort.js';
import type { MealPlan } from '../../domain/entities/MealPlan.js';

export class OpenAINutritionPlanGeneratorAdapter implements NutritionPlanGeneratorPort {
  constructor(private openai: OpenAI) {}

  async generate(input: GenerateInput): Promise<MealPlan> {
    const { userId, profile } = input;

    const systemPrompt = `You are a certified nutritionist with 10+ years experience. Create safe, effective, personalized meal plans.

IMPORTANT: Respond ONLY with valid JSON matching EXACTLY this structure. No explanations, no markdown, no extra text.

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
      "instructions": "Mix oats with water, microwave 2min, top with whey and banana (optional)"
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
        "day": 1, // 1=Monday .. 7=Sunday
        "meals": [ "Breakfast: Protein Oatmeal", "Lunch: Chicken Salad" ] // EXACT names from meals array
      }
    ]
  }
}

Guidelines:
- 4-6 meals/day (breakfast, mid-morning snack, lunch, afternoon snack, dinner, evening snack).
- Total daily calories: 2200-2800 based on profile (men higher, deficit/surplus per goals).
- Macros approx 40% protein, 40% carbs, 20% fat (adjust: loseWeight=lower carbs).
- Beginner: simple no-cook/prep.
- Varied proteins/carbs/veggies, grocery list aggregated with quantities.
- Realistic, affordable ingredients.
- 7-day cycle.
- Goals priority: ${profile.goals.slice(0,2).join(', ')}.
- Safe for age ${profile.age}, weight ${profile.weightKg}kg.`;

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
      max_tokens: 2000,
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
    const plan: MealPlan = {
      id: crypto.randomUUID(),
      userId,
      name: planJson.name,
      meals: planJson.meals,
      groceryList: planJson.groceryList,
      schedule: planJson.schedule,
    };

    return plan;
  }
}
