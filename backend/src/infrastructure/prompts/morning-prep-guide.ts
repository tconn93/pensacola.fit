/**
 * Morning prep guide prompt (ADR-011).
 *
 * For each dinner recipe in the meal plan, generates 2-4 simple morning prep tasks
 * that take under 5 minutes each — think "take chicken out of freezer" or "marinate tofu."
 */
import type { MealPlan } from '../../domain/types.js';

const SYSTEM_PROMPT = `You are a meal-prep time-management expert. For each dinner recipe in a weekly meal plan, generate 2-4 simple morning prep tasks. Each task must take less than 5 minutes and be something the client can do before leaving for work.

Output must be valid JSON matching this exact structure:
{
  "dailyPrep": [
    {
      "day": 1,
      "date": "Monday",
      "tasks": [
        {
          "mealName": "Dinner: Grilled Chicken & Veggies",
          "task": "Take 2 chicken breasts out of the freezer. Place in fridge to thaw.",
          "estimatedMinutes": 2
        }
      ]
    }
  ]
}

Guidelines:
- Focus on dinner meals (lunch prep is optional bonus).
- Tasks should be concrete, actionable, and reference specific ingredients from the recipe.
- Examples: thawing proteins, marinating, chopping veggies, soaking grains, setting out canned goods, preheating reminders.
- Keep each task under 5 minutes.
- 2-4 tasks per dinner meal.
- Day numbering matches the meal plan (1 = first day, 7 = last day).`;

export function buildMorningPrepPrompts(mealPlan: MealPlan): { system: string; user: string } {
  const dinnerMeals = mealPlan.meals.filter(
    (m) => m.name.toLowerCase().includes('dinner') || m.name.toLowerCase().includes('supper'),
  );

  const user = [
    `Meal Plan: ${mealPlan.name}`,
    `Duration: ${mealPlan.schedule.durationDays} days`,
    `Dinner Meals:`,
    ...(dinnerMeals.length > 0
      ? dinnerMeals.map(
          (m) =>
            `- ${m.name}: ${m.ingredients.join(', ')} (${m.instructions || 'no instructions provided'})`,
        )
      : mealPlan.meals.map(
          (m) =>
            `- ${m.name}: ${m.ingredients.join(', ')} (${m.instructions || 'no instructions provided'})`,
        )),
    ``,
    `Generate the morning prep guide for each day.`,
  ].join('\n');

  return { system: SYSTEM_PROMPT, user };
}
