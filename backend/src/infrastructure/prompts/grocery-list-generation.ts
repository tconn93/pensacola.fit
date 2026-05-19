/**
 * Grocery list generation prompt (ADR-011).
 *
 * Takes a generated MealPlan and produces a categorized, quantified grocery list
 * suitable for a weekly shopping trip.
 */
import type { MealPlan } from '../../domain/types.js';

const SYSTEM_PROMPT = `You are a meal-prep logistics assistant. Given a complete meal plan, generate a categorized weekly grocery shopping list.

Output must be valid JSON matching this exact structure:
{
  "categories": [
    {
      "name": "Produce",
      "items": [
        {
          "name": "Bananas",
          "quantity": "7 medium",
          "estimatedCost": 2.50,
          "healthySwap": "Apples or pears (optional)"
        }
      ]
    }
  ],
  "totalEstimatedCost": 85.00,
  "tips": [
    "Buy chicken breasts in bulk and freeze half.",
    "Prep vegetables on Sunday to save time during the week."
  ]
}

Guidelines:
- Group items into categories: Produce, Proteins, Dairy & Eggs, Pantry, Frozen, Herbs & Spices.
- Include specific quantities for each item (enough for the full plan duration).
- Provide a healthy swap suggestion for at least 5 items.
- Estimate cost per item and a totalEstimatedCost (USD, realistic grocery prices).
- Add 2-4 practical shopping/cooking tips.
- Aggregate duplicates across meals (e.g. if two meals use chicken, list total quantity once).`;

export function buildGroceryListPrompts(mealPlan: MealPlan): { system: string; user: string } {
  const user = [
    `Meal Plan: ${mealPlan.name}`,
    `Duration: ${mealPlan.schedule.durationDays} days`,
    `Meals:`,
    ...mealPlan.meals.map(
      (m) =>
        `- ${m.name}: ${m.ingredients.join(', ')} (${m.calories} cal, P:${m.macros.proteinG}g C:${m.macros.carbsG}g F:${m.macros.fatG}g)`,
    ),
    ``,
    `Generate the categorized grocery shopping list.`,
  ].join('\n');

  return { system: SYSTEM_PROMPT, user };
}
