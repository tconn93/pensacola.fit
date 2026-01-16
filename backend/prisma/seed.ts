import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Sample User
  const user = await prisma.user.upsert({
    where: { email: 'test@example.com' },
    update: {},
    create: {
      email: 'test@example.com',
      profile: {
        name: 'Test User',
        age: 30,
        weight: 80,
        height: 175,
        goals: ['lose weight', 'build muscle'],
        fitnessLevel: 'beginner',
        preferences: {}
      }
    }
  });

  console.log(`Created/updated user ${user.id}`);

  // Sample Workout Plan
  const workoutPlan = await prisma.workoutPlan.create({
    data: {
      userId: user.id,
      name: 'Beginner Full Body Plan',
      description: 'Weekly full body workout for beginners',
      exercises: [
        {
          name: 'Pushups',
          sets: 3,
          reps: '8-12',
          rest: 60,
          videoUrl: 'https://www.youtube.com/watch?v=IODxDxX7oi4'
        },
        {
          name: 'Bodyweight Squats',
          sets: 3,
          reps: '10-15',
          rest: 60,
          videoUrl: 'https://www.youtube.com/watch?v=aclHkVaku9U'
        },
        {
          name: 'Plank',
          sets: 3,
          reps: '20-30s',
          rest: 60
        }
      ],
      schedule: {
        durationWeeks: 4,
        days: [
          { dayOfWeek: 1, workouts: ['full-body'] },
          { dayOfWeek: 3, workouts: ['full-body'] },
          { dayOfWeek: 5, workouts: ['full-body'] }
        ]
      }
    }
  });

  console.log(`Created workout plan ${workoutPlan.id}`);

  // Sample Meal Plan
  const mealPlan = await prisma.mealPlan.create({
    data: {
      userId: user.id,
      name: 'Balanced Meal Plan',
      meals: [
        {
          name: 'Breakfast: Oatmeal with fruits',
          ingredients: ['oats', 'banana', 'almond milk'],
          calories: 400,
          macros: { protein: 10, carbs: 60, fat: 10 },
          instructions: 'Cook oats...'
        },
        // Add more...
      ],
      groceryList: ['oats', 'bananas', 'almond milk', 'chicken', 'veggies'],
      schedule: {
        durationDays: 7,
        dailyMeals: ['breakfast', 'lunch', 'dinner']
      }
    }
  });

  console.log(`Created meal plan ${mealPlan.id}`);

  // Sample Progress
  await prisma.progress.create({
    data: {
      userId: user.id,
      weight: 80.5,
      notes: 'Starting weight'
    }
  });

  console.log('Database seeded successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
