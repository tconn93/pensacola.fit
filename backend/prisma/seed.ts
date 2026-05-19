import { PrismaClient, Difficulty, HabitCategory } from '@prisma/client';

const prisma = new PrismaClient();

// ──────────────────────────────────────────────
// TYPE DEFINITIONS
// ──────────────────────────────────────────────

interface VariationDef {
  name: string;
  equipment: string[];
}

interface ExerciseTemplate {
  baseName: string;
  variations: VariationDef[];
  primaryMuscle: string;
  secondaryMuscles: string[];
  instructions: string[];
  difficulty: Difficulty;
}

// ──────────────────────────────────────────────
// VARIATION HELPERS
// ──────────────────────────────────────────────

function eq(name: string): VariationDef {
  return { name, equipment: [name] };
}
function eqAdj(name: string, ...extra: string[]): VariationDef {
  return { name, equipment: [name, ...extra] };
}

const bodyweight: VariationDef = { name: 'Bodyweight', equipment: ['Bodyweight'] };
const band: VariationDef = { name: 'Resistance Band', equipment: ['Resistance Band'] };
const kb: VariationDef = { name: 'Kettlebell', equipment: ['Kettlebell'] };
const medBall: VariationDef = { name: 'Medicine Ball', equipment: ['Medicine Ball'] };
const foam: VariationDef = { name: 'Foam Roller', equipment: ['Foam Roller'] };

// ──────────────────────────────────────────────
// EXERCISE TEMPLATES BY MUSCLE GROUP
// ──────────────────────────────────────────────

const templates: ExerciseTemplate[] = [
  // ═══════════════ CHEST ═══════════════
  {
    baseName: 'Bench Press',
    variations: [
      eqAdj('Barbell', 'Bench'),
      eqAdj('Dumbbell', 'Bench'),
      eqAdj('Smith Machine', 'Bench'),
      { name: 'Incline Barbell', equipment: ['Barbell', 'Incline Bench'] },
      { name: 'Incline Dumbbell', equipment: ['Dumbbell', 'Incline Bench'] },
      { name: 'Decline Barbell', equipment: ['Barbell', 'Decline Bench'] },
      { name: 'Close-Grip Barbell', equipment: ['Barbell', 'Bench'] },
      { name: 'Wide-Grip Barbell', equipment: ['Barbell', 'Bench'] },
    ],
    primaryMuscle: 'Chest',
    secondaryMuscles: ['Triceps', 'Shoulders'],
    instructions: [
      'Lie flat on a bench with feet planted on the floor',
      'Grip the bar/press with proper hand position',
      'Lower the weight to your chest with controlled movement',
      'Press the weight back up to full arm extension',
      'Keep shoulder blades retracted throughout the movement',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Chest Fly',
    variations: [
      eqAdj('Dumbbell', 'Bench'),
      { name: 'Cable', equipment: ['Cable Machine'] },
      { name: 'Machine', equipment: ['Pec Deck Machine'] },
      { name: 'Incline Dumbbell', equipment: ['Dumbbell', 'Incline Bench'] },
      { name: 'Standing Cable', equipment: ['Cable Machine'] },
      { name: 'Low Cable', equipment: ['Cable Machine'] },
      bodyweight,
      band,
    ],
    primaryMuscle: 'Chest',
    secondaryMuscles: ['Shoulders'],
    instructions: [
      'Position yourself with arms extended out to sides',
      'Maintain a slight bend in the elbows',
      'Bring hands together in an arc motion',
      'Squeeze chest at the peak of the movement',
      'Return to starting position with control',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Push-Up',
    variations: [
      { name: 'Standard', equipment: ['Bodyweight'] },
      { name: 'Wide-Grip', equipment: ['Bodyweight'] },
      { name: 'Close-Grip (Diamond)', equipment: ['Bodyweight'] },
      { name: 'Decline', equipment: ['Bodyweight', 'Bench'] },
      { name: 'Incline', equipment: ['Bodyweight', 'Bench'] },
      { name: 'Clapping', equipment: ['Bodyweight'] },
      { name: 'One-Arm', equipment: ['Bodyweight'] },
      { name: 'Spiderman', equipment: ['Bodyweight'] },
      band,
      { name: 'Weighted Vest', equipment: ['Weighted Vest'] },
    ],
    primaryMuscle: 'Chest',
    secondaryMuscles: ['Triceps', 'Shoulders', 'Core'],
    instructions: [
      'Start in plank position with hands shoulder-width apart',
      'Keep body in a straight line from head to heels',
      'Lower chest toward the ground by bending elbows',
      'Push back up to starting position',
      'Maintain core tension throughout the movement',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Dumbbell Pullover',
    variations: [
      eqAdj('Dumbbell', 'Bench'),
      eq('Barbell'),
      { name: 'Cable', equipment: ['Cable Machine'] },
      { name: 'Machine', equipment: ['Pullover Machine'] },
      band,
    ],
    primaryMuscle: 'Chest',
    secondaryMuscles: ['Back', 'Triceps'],
    instructions: [
      'Lie across a bench with only upper back supported',
      'Hold weight with both hands above chest',
      'Lower weight behind head in an arc motion',
      'Pull weight back to starting position',
      'Keep arms slightly bent throughout',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Cable Crossover',
    variations: [
      { name: 'High-to-Low', equipment: ['Cable Machine'] },
      { name: 'Low-to-High', equipment: ['Cable Machine'] },
      { name: 'Mid-Level', equipment: ['Cable Machine'] },
      { name: 'Single-Arm', equipment: ['Cable Machine'] },
      band,
    ],
    primaryMuscle: 'Chest',
    secondaryMuscles: ['Shoulders'],
    instructions: [
      'Set cables to appropriate height',
      'Stand centered between cable stacks',
      'Pull handles together in front of body',
      'Squeeze chest at peak contraction',
      'Return to starting position with control',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Dip',
    variations: [
      { name: 'Parallel Bar', equipment: ['Dip Bars'] },
      { name: 'Bench', equipment: ['Bench'] },
      { name: 'Ring', equipment: ['Gymnastic Rings'] },
      { name: 'Weighted', equipment: ['Dip Bars', 'Weight Belt'] },
      { name: 'Machine-Assisted', equipment: ['Dip Machine'] },
    ],
    primaryMuscle: 'Chest',
    secondaryMuscles: ['Triceps', 'Shoulders'],
    instructions: [
      'Support yourself on parallel bars or bench edge',
      'Lower body by bending elbows to at least 90 degrees',
      'Lean slightly forward for chest emphasis',
      'Push back up to full arm extension',
      'Control the descent, do not bounce at the bottom',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Plate Press',
    variations: [
      eq('Weight Plate'),
      { name: 'Medicine Ball', equipment: ['Medicine Ball'] },
      { name: 'Swiss Bar', equipment: ['Swiss Bar', 'Bench'] },
    ],
    primaryMuscle: 'Chest',
    secondaryMuscles: ['Triceps', 'Shoulders'],
    instructions: [
      'Lie on a bench holding weight/plate at chest',
      'Press weight directly upward',
      'Lower with control back to chest',
      'Keep wrists straight and stable',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Around the World',
    variations: [
      eq('Dumbbell'),
      { name: 'Cable', equipment: ['Cable Machine'] },
      { name: 'Plate', equipment: ['Weight Plate'] },
    ],
    primaryMuscle: 'Chest',
    secondaryMuscles: ['Shoulders'],
    instructions: [
      'Lie on bench with arms extended to sides',
      'Keeping arms straight, arc weight in a semi-circle overhead',
      'Return along the same path',
      'Keep movement slow and controlled',
    ],
    difficulty: 'ADVANCED',
  },
  {
    baseName: 'Svend Press',
    variations: [
      eq('Weight Plate'),
      eq('Dumbbell'),
    ],
    primaryMuscle: 'Chest',
    secondaryMuscles: ['Shoulders'],
    instructions: [
      'Press two plates or dumbbells together with palms',
      'Extend arms forward while maintaining pressure',
      'Return to chest with constant squeeze',
      'Keep tension throughout the entire movement',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Hex Press',
    variations: [
      { name: 'Dumbbell', equipment: ['Dumbbell', 'Bench'] },
      { name: 'Kettlebell', equipment: ['Kettlebell', 'Bench'] },
    ],
    primaryMuscle: 'Chest',
    secondaryMuscles: ['Triceps'],
    instructions: [
      'Press dumbbells together and hold at chest',
      'Press upward while keeping weights squeezed together',
      'Lower with control maintaining pressure',
      'Keep elbows tucked at 45 degrees',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Landmine Press',
    variations: [
      { name: 'Standing Single-Arm', equipment: ['Barbell', 'Landmine Attachment'] },
      { name: 'Kneeling Single-Arm', equipment: ['Barbell', 'Landmine Attachment'] },
      { name: 'Half-Kneeling', equipment: ['Barbell', 'Landmine Attachment'] },
      { name: 'Two-Hand', equipment: ['Barbell', 'Landmine Attachment'] },
    ],
    primaryMuscle: 'Chest',
    secondaryMuscles: ['Shoulders', 'Triceps', 'Core'],
    instructions: [
      'Anchor one end of barbell in landmine attachment',
      'Load opposite end with weight',
      'Press the bar upward and forward',
      'Control the descent back to shoulder',
      'Brace core throughout the movement',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Medicine Ball Chest Pass',
    variations: [
      eq('Medicine Ball'),
      { name: 'Slam Ball', equipment: ['Slam Ball'] },
    ],
    primaryMuscle: 'Chest',
    secondaryMuscles: ['Triceps', 'Core'],
    instructions: [
      'Stand facing a wall with medicine ball at chest',
      'Explosively push the ball forward with both hands',
      'Catch the rebound and repeat',
      'Generate power from the chest',
    ],
    difficulty: 'BEGINNER',
  },

  // ═══════════════ BACK ═══════════════
  {
    baseName: 'Pull-Up',
    variations: [
      { name: 'Standard', equipment: ['Pull-Up Bar'] },
      { name: 'Wide-Grip', equipment: ['Pull-Up Bar'] },
      { name: 'Close-Grip', equipment: ['Pull-Up Bar'] },
      { name: 'Neutral-Grip', equipment: ['Pull-Up Bar'] },
      { name: 'Weighted', equipment: ['Pull-Up Bar', 'Weight Belt'] },
      { name: 'Assisted Machine', equipment: ['Pull-Up Machine'] },
      { name: 'Banded', equipment: ['Pull-Up Bar', 'Resistance Band'] },
      { name: 'Commando', equipment: ['Pull-Up Bar'] },
    ],
    primaryMuscle: 'Back',
    secondaryMuscles: ['Biceps', 'Core'],
    instructions: [
      'Hang from pull-up bar with chosen grip',
      'Pull yourself up until chin clears the bar',
      'Squeeze back muscles at the top',
      'Lower yourself with control to full extension',
      'Avoid swinging or using momentum',
    ],
    difficulty: 'ADVANCED',
  },
  {
    baseName: 'Row',
    variations: [
      { name: 'Barbell', equipment: ['Barbell'] },
      { name: 'Dumbbell Single-Arm', equipment: ['Dumbbell', 'Bench'] },
      { name: 'Seated Cable', equipment: ['Cable Machine'] },
      { name: 'Machine', equipment: ['Row Machine'] },
      { name: 'T-Bar', equipment: ['T-Bar Row Machine'] },
      { name: 'Meadows', equipment: ['Barbell', 'Landmine Attachment'] },
      { name: 'Chest-Supported Dumbbell', equipment: ['Dumbbell', 'Incline Bench'] },
      { name: 'Inverted', equipment: ['Bodyweight', 'Suspension Trainer'] },
    ],
    primaryMuscle: 'Back',
    secondaryMuscles: ['Biceps', 'Shoulders'],
    instructions: [
      'Set up with proper stance and grip',
      'Hinge at hips maintaining flat back',
      'Pull weight toward lower chest or waist',
      'Squeeze shoulder blades together at peak',
      'Lower weight with controlled motion',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Lat Pulldown',
    variations: [
      { name: 'Wide-Grip', equipment: ['Lat Pulldown Machine'] },
      { name: 'Close-Grip', equipment: ['Lat Pulldown Machine'] },
      { name: 'Reverse-Grip', equipment: ['Lat Pulldown Machine'] },
      { name: 'Neutral-Grip', equipment: ['Lat Pulldown Machine'] },
      { name: 'Single-Arm', equipment: ['Lat Pulldown Machine'] },
      { name: 'Behind-Neck', equipment: ['Lat Pulldown Machine'] },
      { name: 'Straight-Arm', equipment: ['Lat Pulldown Machine'] },
      band,
    ],
    primaryMuscle: 'Back',
    secondaryMuscles: ['Biceps', 'Shoulders'],
    instructions: [
      'Sit at lat pulldown station with thighs secured',
      'Grip the bar with chosen hand position',
      'Pull bar down to upper chest',
      'Squeeze lats at bottom position',
      'Return bar to start with controlled motion',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Deadlift',
    variations: [
      { name: 'Conventional', equipment: ['Barbell'] },
      { name: 'Sumo', equipment: ['Barbell'] },
      { name: 'Romanian', equipment: ['Barbell'] },
      { name: 'Trap Bar', equipment: ['Trap Bar'] },
      { name: 'Dumbbell', equipment: ['Dumbbell'] },
      { name: 'Single-Leg Romanian', equipment: ['Dumbbell'] },
      { name: 'Stiff-Leg', equipment: ['Barbell'] },
      { name: 'Deficit', equipment: ['Barbell', 'Weight Plate'] },
    ],
    primaryMuscle: 'Back',
    secondaryMuscles: ['Glutes', 'Hamstrings', 'Core'],
    instructions: [
      'Stand with feet hip-width, bar over midfoot',
      'Hinge at hips and bend knees to grip the bar',
      'Keep back flat and chest up throughout',
      'Drive through heels to stand up with the weight',
      'Lower bar back to ground with control',
    ],
    difficulty: 'ADVANCED',
  },
  {
    baseName: 'Face Pull',
    variations: [
      { name: 'Cable', equipment: ['Cable Machine'] },
      band,
      { name: 'Bent-Over Dumbbell', equipment: ['Dumbbell'] },
    ],
    primaryMuscle: 'Back',
    secondaryMuscles: ['Shoulders'],
    instructions: [
      'Set cable at upper chest height with rope attachment',
      'Pull rope toward face, separating hands',
      'Externally rotate shoulders at end position',
      'Squeeze rear delts and upper back',
      'Return with control to starting position',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Chin-Up',
    variations: [
      { name: 'Standard', equipment: ['Pull-Up Bar'] },
      { name: 'Weighted', equipment: ['Pull-Up Bar', 'Weight Belt'] },
      { name: 'L-Sit', equipment: ['Pull-Up Bar'] },
      { name: 'Banded', equipment: ['Pull-Up Bar', 'Resistance Band'] },
      { name: 'Assisted Machine', equipment: ['Pull-Up Machine'] },
    ],
    primaryMuscle: 'Back',
    secondaryMuscles: ['Biceps'],
    instructions: [
      'Grip bar with palms facing you, shoulder-width',
      'Hang with arms fully extended',
      'Pull up until chin clears the bar',
      'Squeeze biceps and back at the top',
      'Lower slowly to full extension',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Rack Pull',
    variations: [
      eqAdj('Barbell', 'Power Rack'),
      { name: 'Block', equipment: ['Barbell', 'Blocks'] },
      { name: 'Snatch-Grip', equipment: ['Barbell', 'Power Rack'] },
    ],
    primaryMuscle: 'Back',
    secondaryMuscles: ['Glutes', 'Hamstrings', 'Traps'],
    instructions: [
      'Set bar on rack pins just below knee level',
      'Grip bar with overhand or mixed grip',
      'Drive through heels to stand erect',
      'Squeeze glutes at lockout',
      'Lower bar back to pins with control',
    ],
    difficulty: 'ADVANCED',
  },
  {
    baseName: 'Pullover',
    variations: [
      { name: 'Machine', equipment: ['Pullover Machine'] },
      { name: 'Dumbbell', equipment: ['Dumbbell', 'Bench'] },
      { name: 'Cable', equipment: ['Cable Machine'] },
    ],
    primaryMuscle: 'Back',
    secondaryMuscles: ['Chest', 'Triceps'],
    instructions: [
      'Sit or lie in position with arms overhead',
      'Pull the weight down in an arc motion',
      'Focus on engaging lats throughout',
      'Return to start with control',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Good Morning',
    variations: [
      eq('Barbell'),
      eq('Dumbbell'),
      band,
      { name: 'Seated', equipment: ['Barbell'] },
    ],
    primaryMuscle: 'Back',
    secondaryMuscles: ['Hamstrings', 'Glutes'],
    instructions: [
      'Place barbell across upper back',
      'With slight knee bend, hinge forward at hips',
      'Maintain flat back throughout movement',
      'Lower until torso is near parallel to floor',
      'Return to standing by driving hips forward',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Renegade Row',
    variations: [
      eq('Dumbbell'),
      kb,
      { name: 'Kettlebell Double', equipment: ['Kettlebell'] },
    ],
    primaryMuscle: 'Back',
    secondaryMuscles: ['Core', 'Shoulders', 'Biceps'],
    instructions: [
      'Start in push-up position gripping dumbbells',
      'Row one dumbbell to your hip while balancing',
      'Keep hips square to the ground',
      'Lower dumbbell with control',
      'Alternate sides while maintaining plank position',
    ],
    difficulty: 'ADVANCED',
  },
  {
    baseName: 'Dumbbell Pullover Row',
    variations: [
      eq('Dumbbell'),
      kb,
      band,
    ],
    primaryMuscle: 'Back',
    secondaryMuscles: ['Chest'],
    instructions: [
      'Lie on bench, hold dumbbell above chest',
      'Lower dumbbell behind head while bending elbows',
      'Pull back to start position engaging lats',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Back Extension',
    variations: [
      { name: 'Hyperextension Bench', equipment: ['Hyperextension Bench'] },
      { name: 'Floor', equipment: ['Bodyweight'] },
      { name: 'Weighted Hyperextension', equipment: ['Hyperextension Bench', 'Weight Plate'] },
      band,
    ],
    primaryMuscle: 'Back',
    secondaryMuscles: ['Glutes', 'Hamstrings'],
    instructions: [
      'Position yourself on hyperextension bench',
      'Hinge forward at hips with straight back',
      'Raise torso until body forms straight line',
      'Squeeze lower back and glutes at top',
      'Lower with control, do not round spine',
    ],
    difficulty: 'BEGINNER',
  },

  // ═══════════════ SHOULDERS ═══════════════
  {
    baseName: 'Overhead Press',
    variations: [
      { name: 'Barbell Standing', equipment: ['Barbell'] },
      { name: 'Dumbbell Seated', equipment: ['Dumbbell', 'Bench'] },
      { name: 'Dumbbell Standing', equipment: ['Dumbbell'] },
      { name: 'Smith Machine', equipment: ['Smith Machine'] },
      { name: 'Arnold Press', equipment: ['Dumbbell', 'Bench'] },
      { name: 'Behind-Neck Barbell', equipment: ['Barbell'] },
      { name: 'Push Press', equipment: ['Barbell'] },
      { name: 'Single-Arm Dumbbell', equipment: ['Dumbbell'] },
    ],
    primaryMuscle: 'Shoulders',
    secondaryMuscles: ['Triceps', 'Core'],
    instructions: [
      'Position weight at shoulder level',
      'Press directly overhead until arms are extended',
      'Keep core braced, avoid excessive back arch',
      'Lower weight back to shoulders with control',
      'Breathe out during the press phase',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Lateral Raise',
    variations: [
      eq('Dumbbell'),
      { name: 'Cable', equipment: ['Cable Machine'] },
      { name: 'Machine', equipment: ['Lateral Raise Machine'] },
      band,
      { name: 'Leaning Cable', equipment: ['Cable Machine'] },
      { name: 'Cable Behind-Back', equipment: ['Cable Machine'] },
    ],
    primaryMuscle: 'Shoulders',
    secondaryMuscles: ['Traps'],
    instructions: [
      'Hold weights at sides with slight elbow bend',
      'Raise arms out to sides until parallel with floor',
      'Lead with elbows, not hands',
      'Pause briefly at top position',
      'Lower with control, do not use momentum',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Front Raise',
    variations: [
      eq('Dumbbell'),
      { name: 'Barbell', equipment: ['Barbell'] },
      { name: 'Cable', equipment: ['Cable Machine'] },
      eq('Weight Plate'),
      band,
      { name: 'Alternating Dumbbell', equipment: ['Dumbbell'] },
    ],
    primaryMuscle: 'Shoulders',
    secondaryMuscles: ['Chest'],
    instructions: [
      'Hold weight in front of thighs',
      'Raise arms forward until parallel with floor',
      'Keep arms straight with slight elbow bend',
      'Pause at top before lowering',
      'Avoid using body swing to raise weight',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Reverse Fly',
    variations: [
      eq('Dumbbell'),
      { name: 'Machine', equipment: ['Rear Delt Machine'] },
      { name: 'Cable', equipment: ['Cable Machine'] },
      band,
      { name: 'Bent-Over Cable', equipment: ['Cable Machine'] },
    ],
    primaryMuscle: 'Shoulders',
    secondaryMuscles: ['Back'],
    instructions: [
      'Bend forward with flat back, arms hanging down',
      'Raise arms out to sides squeezing shoulder blades',
      'Keep slight bend in elbows',
      'Pause at the top position',
      'Lower with control to starting position',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Upright Row',
    variations: [
      eq('Barbell'),
      eq('Dumbbell'),
      { name: 'Cable', equipment: ['Cable Machine'] },
      { name: 'EZ Bar', equipment: ['EZ Bar'] },
      band,
    ],
    primaryMuscle: 'Shoulders',
    secondaryMuscles: ['Traps', 'Biceps'],
    instructions: [
      'Hold weight in front of thighs with overhand grip',
      'Pull weight up along body to chin level',
      'Lead with elbows, keeping them above wrists',
      'Lower weight back down with control',
      'Do not pull higher than shoulder level',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Shrug',
    variations: [
      eq('Barbell'),
      eq('Dumbbell'),
      { name: 'Machine', equipment: ['Shrug Machine'] },
      { name: 'Behind-Back Barbell', equipment: ['Barbell'] },
      { name: 'Cable', equipment: ['Cable Machine'] },
    ],
    primaryMuscle: 'Shoulders',
    secondaryMuscles: ['Traps'],
    instructions: [
      'Hold heavy weight at arm length by sides',
      'Elevate shoulders toward ears as high as possible',
      'Hold contraction at top for 1-2 seconds',
      'Lower shoulders under control',
      'Do not roll shoulders, move straight up and down',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Push Press',
    variations: [
      eq('Barbell'),
      eq('Dumbbell'),
      kb,
      { name: 'Behind-Neck', equipment: ['Barbell'] },
    ],
    primaryMuscle: 'Shoulders',
    secondaryMuscles: ['Triceps', 'Legs'],
    instructions: [
      'Hold weight at shoulder level',
      'Dip by bending knees slightly',
      'Explosively drive upward with legs',
      'Press weight overhead using leg momentum',
      'Lower weight back to shoulders under control',
    ],
    difficulty: 'ADVANCED',
  },
  {
    baseName: 'Plate Front Raise Circle',
    variations: [
      eq('Weight Plate'),
      eq('Dumbbell'),
    ],
    primaryMuscle: 'Shoulders',
    secondaryMuscles: ['Chest', 'Back'],
    instructions: [
      'Hold weight plate at waist with both hands',
      'Raise plate in circular motion upward',
      'Complete full rotation overhead',
      'Control the descent through the full arc',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Lu Raise',
    variations: [
      eq('Dumbbell'),
      { name: 'Plate', equipment: ['Weight Plate'] },
    ],
    primaryMuscle: 'Shoulders',
    secondaryMuscles: ['Traps'],
    instructions: [
      'Start with weights at sides',
      'Raise weights to sides with thumbs up rotation',
      'Combine lateral raise with external rotation',
      'Lower with control',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Cuban Press',
    variations: [
      eq('Dumbbell'),
      { name: 'Barbell', equipment: ['Barbell'] },
      band,
    ],
    primaryMuscle: 'Shoulders',
    secondaryMuscles: ['Rotator Cuff'],
    instructions: [
      'Stand holding weights at sides, elbows at 90 degrees',
      'Externally rotate arms upward',
      'Then press weights overhead',
      'Reverse the motion to return',
      'Use light weight and focus on form',
    ],
    difficulty: 'INTERMEDIATE',
  },

  // ═══════════════ BICEPS ═══════════════
  {
    baseName: 'Bicep Curl',
    variations: [
      eq('Dumbbell'),
      eq('Barbell'),
      { name: 'EZ Bar', equipment: ['EZ Bar'] },
      { name: 'Cable', equipment: ['Cable Machine'] },
      { name: 'Machine', equipment: ['Bicep Curl Machine'] },
      band,
      { name: 'Preacher Dumbbell', equipment: ['Dumbbell', 'Preacher Bench'] },
      { name: 'Preacher EZ Bar', equipment: ['EZ Bar', 'Preacher Bench'] },
    ],
    primaryMuscle: 'Biceps',
    secondaryMuscles: ['Forearms'],
    instructions: [
      'Stand holding weight with palms facing forward',
      'Curl weight upward by flexing elbows',
      'Keep upper arms stationary throughout',
      'Squeeze biceps at the top position',
      'Lower weight with controlled motion',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Hammer Curl',
    variations: [
      eq('Dumbbell'),
      { name: 'Cable Rope', equipment: ['Cable Machine'] },
      band,
      { name: 'Alternating Dumbbell', equipment: ['Dumbbell'] },
    ],
    primaryMuscle: 'Biceps',
    secondaryMuscles: ['Forearms'],
    instructions: [
      'Hold dumbbells at sides with neutral grip (palms facing in)',
      'Curl weights upward keeping neutral wrist position',
      'Squeeze at the top',
      'Lower with control',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Concentration Curl',
    variations: [
      eqAdj('Dumbbell', 'Bench'),
      { name: 'Cable', equipment: ['Cable Machine'] },
      band,
    ],
    primaryMuscle: 'Biceps',
    secondaryMuscles: ['Forearms'],
    instructions: [
      'Sit on bench, rest elbow against inner thigh',
      'Curl dumbbell upward toward shoulder',
      'Squeeze bicep hard at peak contraction',
      'Lower with slow, controlled eccentric',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Incline Curl',
    variations: [
      { name: 'Dumbbell', equipment: ['Dumbbell', 'Incline Bench'] },
      { name: 'Cable', equipment: ['Cable Machine', 'Incline Bench'] },
    ],
    primaryMuscle: 'Biceps',
    secondaryMuscles: ['Forearms'],
    instructions: [
      'Sit on incline bench set at 45-60 degrees',
      'Let arms hang straight down holding dumbbells',
      'Curl weights up while keeping upper arms back',
      'Squeeze biceps and lower with control',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Reverse Curl',
    variations: [
      eq('Barbell'),
      { name: 'EZ Bar', equipment: ['EZ Bar'] },
      eq('Dumbbell'),
      { name: 'Cable', equipment: ['Cable Machine'] },
    ],
    primaryMuscle: 'Biceps',
    secondaryMuscles: ['Forearms'],
    instructions: [
      'Grip bar with palms facing down (pronated)',
      'Curl weight upward keeping upper arms still',
      'Focus on forearm engagement',
      'Lower under control',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Spider Curl',
    variations: [
      { name: 'Dumbbell', equipment: ['Dumbbell', 'Preacher Bench'] },
      { name: 'EZ Bar', equipment: ['EZ Bar', 'Preacher Bench'] },
    ],
    primaryMuscle: 'Biceps',
    secondaryMuscles: ['Forearms'],
    instructions: [
      'Lie chest-down on the angled side of preacher bench',
      'Let arms hang straight down with weight',
      'Curl weight up toward shoulders',
      'Squeeze biceps at peak',
      'Lower with control',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Drag Curl',
    variations: [
      eq('Barbell'),
      { name: 'EZ Bar', equipment: ['EZ Bar'] },
      eq('Dumbbell'),
    ],
    primaryMuscle: 'Biceps',
    secondaryMuscles: ['Shoulders'],
    instructions: [
      'Hold barbell with hands shoulder-width, palms up',
      'Drag bar up along front of body by pulling elbows back',
      'Keep bar in contact with torso throughout',
      'Lower bar back down along body',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Zottman Curl',
    variations: [
      eq('Dumbbell'),
    ],
    primaryMuscle: 'Biceps',
    secondaryMuscles: ['Forearms'],
    instructions: [
      'Curl dumbbells up with palms facing up',
      'At the top, rotate to palms facing down',
      'Lower with reverse grip (pronated)',
      'Rotate back to palms up at bottom',
    ],
    difficulty: 'INTERMEDIATE',
  },

  // ═══════════════ TRICEPS ═══════════════
  {
    baseName: 'Tricep Pushdown',
    variations: [
      { name: 'Cable Rope', equipment: ['Cable Machine'] },
      { name: 'Cable Straight Bar', equipment: ['Cable Machine'] },
      { name: 'Cable V-Bar', equipment: ['Cable Machine'] },
      { name: 'Single-Arm Cable', equipment: ['Cable Machine'] },
      band,
      { name: 'Reverse-Grip Cable', equipment: ['Cable Machine'] },
    ],
    primaryMuscle: 'Triceps',
    secondaryMuscles: [],
    instructions: [
      'Stand at cable station, grip attachment at chest height',
      'Push attachment down by extending elbows',
      'Keep upper arms stationary against sides',
      'Fully extend arms and squeeze triceps',
      'Return to start with controlled motion',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Tricep Extension',
    variations: [
      { name: 'Overhead Dumbbell', equipment: ['Dumbbell'] },
      { name: 'Overhead Cable', equipment: ['Cable Machine'] },
      { name: 'Lying EZ Bar', equipment: ['EZ Bar', 'Bench'] },
      { name: 'Lying Dumbbell', equipment: ['Dumbbell', 'Bench'] },
      { name: 'Overhead Rope', equipment: ['Cable Machine'] },
      band,
      { name: 'Machine', equipment: ['Tricep Extension Machine'] },
    ],
    primaryMuscle: 'Triceps',
    secondaryMuscles: [],
    instructions: [
      'Position weight above or behind head',
      'Extend arms to lift the weight',
      'Keep elbows stationary as much as possible',
      'Squeeze triceps at full extension',
      'Lower with control to starting position',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Close-Grip Bench Press',
    variations: [
      eqAdj('Barbell', 'Bench'),
      { name: 'Smith Machine', equipment: ['Smith Machine', 'Bench'] },
      eqAdj('Dumbbell', 'Bench'),
    ],
    primaryMuscle: 'Triceps',
    secondaryMuscles: ['Chest', 'Shoulders'],
    instructions: [
      'Lie on bench gripping bar with hands shoulder-width',
      'Lower bar to lower chest keeping elbows tight',
      'Press bar back up to full arm extension',
      'Focus on tricep engagement throughout',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Skull Crusher',
    variations: [
      { name: 'EZ Bar', equipment: ['EZ Bar', 'Bench'] },
      { name: 'Dumbbell', equipment: ['Dumbbell', 'Bench'] },
      { name: 'Barbell', equipment: ['Barbell', 'Bench'] },
      band,
    ],
    primaryMuscle: 'Triceps',
    secondaryMuscles: [],
    instructions: [
      'Lie on bench holding weight above chest',
      'Lower weight toward forehead by bending elbows',
      'Keep upper arms perpendicular to floor',
      'Extend arms back to starting position',
      'Control the weight throughout the movement',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Dip',
    variations: [
      { name: 'Parallel Bar Tricep', equipment: ['Dip Bars'] },
      { name: 'Bench Tricep', equipment: ['Bench'] },
      { name: 'Weighted Tricep', equipment: ['Dip Bars', 'Weight Belt'] },
      { name: 'Machine', equipment: ['Dip Machine'] },
    ],
    primaryMuscle: 'Triceps',
    secondaryMuscles: ['Chest', 'Shoulders'],
    instructions: [
      'Support yourself on bars with arms extended',
      'Keep body upright for tricep emphasis',
      'Lower by bending elbows to 90 degrees',
      'Push back up to full extension',
      'Do not flare elbows out',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Kickback',
    variations: [
      eq('Dumbbell'),
      { name: 'Cable', equipment: ['Cable Machine'] },
      band,
    ],
    primaryMuscle: 'Triceps',
    secondaryMuscles: [],
    instructions: [
      'Bend forward supporting one arm on bench',
      'With other arm, extend dumbbell backward',
      'Keep upper arm parallel to floor',
      'Squeeze tricep at full extension',
      'Return to start with control',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Tate Press',
    variations: [
      { name: 'Dumbbell', equipment: ['Dumbbell', 'Bench'] },
    ],
    primaryMuscle: 'Triceps',
    secondaryMuscles: ['Chest'],
    instructions: [
      'Lie on bench holding dumbbells above chest',
      'Lower dumbbells to chest keeping elbows out',
      'Press back up by extending arms',
      'Focus on tricep contraction',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'JM Press',
    variations: [
      { name: 'Barbell', equipment: ['Barbell', 'Bench'] },
      { name: 'Smith Machine', equipment: ['Smith Machine', 'Bench'] },
    ],
    primaryMuscle: 'Triceps',
    secondaryMuscles: [],
    instructions: [
      'Lie on bench, lower barbell toward chin/neck area',
      'Keep elbows at roughly 45 degrees',
      'Press back to starting position',
      'Use controlled, moderate weight',
    ],
    difficulty: 'ADVANCED',
  },

  // ═══════════════ LEGS - QUADS ═══════════════
  {
    baseName: 'Squat',
    variations: [
      { name: 'Barbell Back', equipment: ['Barbell', 'Power Rack'] },
      { name: 'Barbell Front', equipment: ['Barbell'] },
      { name: 'Goblet', equipment: ['Dumbbell'] },
      { name: 'Goblet Kettlebell', equipment: ['Kettlebell'] },
      { name: 'Smith Machine', equipment: ['Smith Machine'] },
      { name: 'Overhead', equipment: ['Barbell'] },
      { name: 'Hack Machine', equipment: ['Hack Squat Machine'] },
      { name: 'Split Squat', equipment: ['Dumbbell'] },
      { name: 'Bulgarian Split', equipment: ['Dumbbell', 'Bench'] },
      { name: 'Pistol', equipment: ['Bodyweight'] },
    ],
    primaryMuscle: 'Quadriceps',
    secondaryMuscles: ['Glutes', 'Hamstrings', 'Core'],
    instructions: [
      'Position bar/weight securely, feet shoulder-width apart',
      'Brace core and maintain upright chest',
      'Descend by bending knees and hips simultaneously',
      'Go as deep as mobility allows, ideally to parallel or below',
      'Drive through heels to return to standing position',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Leg Press',
    variations: [
      { name: 'Standard', equipment: ['Leg Press Machine'] },
      { name: 'Single-Leg', equipment: ['Leg Press Machine'] },
      { name: 'Narrow Stance', equipment: ['Leg Press Machine'] },
      { name: 'Wide Stance', equipment: ['Leg Press Machine'] },
      { name: 'Calf Raise on Leg Press', equipment: ['Leg Press Machine'] },
    ],
    primaryMuscle: 'Quadriceps',
    secondaryMuscles: ['Glutes', 'Hamstrings'],
    instructions: [
      'Sit in leg press machine with back flat against pad',
      'Place feet shoulder-width on platform',
      'Release safety and lower weight by bending knees',
      'Push through entire foot to extend legs',
      'Do not lock knees at full extension',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Lunge',
    variations: [
      { name: 'Walking', equipment: ['Dumbbell'] },
      { name: 'Reverse', equipment: ['Dumbbell'] },
      { name: 'Forward', equipment: ['Dumbbell'] },
      { name: 'Lateral', equipment: ['Dumbbell'] },
      { name: 'Curtsy', equipment: ['Dumbbell'] },
      { name: 'Barbell Walking', equipment: ['Barbell'] },
      { name: 'Bodyweight', equipment: ['Bodyweight'] },
      { name: 'Kettlebell', equipment: ['Kettlebell'] },
    ],
    primaryMuscle: 'Quadriceps',
    secondaryMuscles: ['Glutes', 'Hamstrings', 'Core'],
    instructions: [
      'Stand tall holding weights at sides or on shoulders',
      'Step forward/backward and lower back knee toward floor',
      'Keep front knee aligned over ankle',
      'Push through front heel to return to start',
      'Maintain upright posture throughout',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Leg Extension',
    variations: [
      { name: 'Machine', equipment: ['Leg Extension Machine'] },
      { name: 'Single-Leg', equipment: ['Leg Extension Machine'] },
      { name: 'Banded', equipment: ['Resistance Band'] },
    ],
    primaryMuscle: 'Quadriceps',
    secondaryMuscles: [],
    instructions: [
      'Sit at leg extension machine with pad on shins',
      'Extend legs to full extension',
      'Squeeze quads at top position',
      'Lower with control, do not drop the weight',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Step-Up',
    variations: [
      { name: 'Dumbbell', equipment: ['Dumbbell', 'Box'] },
      { name: 'Barbell', equipment: ['Barbell', 'Box'] },
      { name: 'Kettlebell', equipment: ['Kettlebell', 'Box'] },
      { name: 'Bodyweight', equipment: ['Bodyweight', 'Box'] },
      { name: 'Lateral', equipment: ['Dumbbell', 'Box'] },
    ],
    primaryMuscle: 'Quadriceps',
    secondaryMuscles: ['Glutes', 'Hamstrings'],
    instructions: [
      'Stand facing a box or bench at appropriate height',
      'Place one foot fully on the surface',
      'Drive through the elevated foot to stand up',
      'Control descent back to starting position',
      'Alternate legs or complete all reps on one side first',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Hack Squat',
    variations: [
      { name: 'Machine', equipment: ['Hack Squat Machine'] },
      { name: 'Barbell Behind-Back', equipment: ['Barbell'] },
    ],
    primaryMuscle: 'Quadriceps',
    secondaryMuscles: ['Glutes'],
    instructions: [
      'Position yourself on hack squat machine',
      'Lower by bending knees while keeping back against pad',
      'Descend until thighs are parallel or below',
      'Drive through heels to return to start',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Sissy Squat',
    variations: [
      { name: 'Bodyweight', equipment: ['Bodyweight'] },
      { name: 'Machine', equipment: ['Sissy Squat Machine'] },
      { name: 'Weighted', equipment: ['Weight Plate'] },
    ],
    primaryMuscle: 'Quadriceps',
    secondaryMuscles: ['Core'],
    instructions: [
      'Stand with feet shoulder-width, holding onto support',
      'Lean back while bending knees, keeping hips extended',
      'Descend as far as flexibility allows',
      'Return to standing by contracting quads',
    ],
    difficulty: 'ADVANCED',
  },
  {
    baseName: 'Belt Squat',
    variations: [
      { name: 'Machine', equipment: ['Belt Squat Machine'] },
      { name: 'Platform', equipment: ['Weight Belt', 'Weight Plate', 'Boxes'] },
    ],
    primaryMuscle: 'Quadriceps',
    secondaryMuscles: ['Glutes'],
    instructions: [
      'Attach weight to belt around waist',
      'Stand on elevated platforms',
      'Squat down with upright torso',
      'Drive back up through heels',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Wall Sit',
    variations: [
      { name: 'Bodyweight', equipment: ['Bodyweight'] },
      { name: 'Weighted', equipment: ['Weight Plate'] },
      { name: 'Single-Leg', equipment: ['Bodyweight'] },
    ],
    primaryMuscle: 'Quadriceps',
    secondaryMuscles: ['Glutes', 'Core'],
    instructions: [
      'Lean against wall, slide down until knees at 90 degrees',
      'Hold the position keeping back flat against wall',
      'Breathe steadily throughout the hold',
      'Slide back up to standing when done',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Box Squat',
    variations: [
      { name: 'Barbell', equipment: ['Barbell', 'Box', 'Power Rack'] },
      { name: 'Banded Barbell', equipment: ['Barbell', 'Box', 'Power Rack', 'Resistance Band'] },
    ],
    primaryMuscle: 'Quadriceps',
    secondaryMuscles: ['Glutes', 'Hamstrings'],
    instructions: [
      'Set up box behind you at squat depth',
      'Squat down until you sit briefly on box',
      'Pause momentarily without losing tension',
      'Explosively stand back up',
    ],
    difficulty: 'INTERMEDIATE',
  },

  // ═══════════════ LEGS - HAMSTRINGS ═══════════════
  {
    baseName: 'Leg Curl',
    variations: [
      { name: 'Lying Machine', equipment: ['Leg Curl Machine'] },
      { name: 'Seated Machine', equipment: ['Leg Curl Machine'] },
      { name: 'Standing Single-Leg', equipment: ['Leg Curl Machine'] },
      band,
      { name: 'Nordic', equipment: ['Bodyweight'] },
      { name: 'Sliding', equipment: ['Slider'] },
    ],
    primaryMuscle: 'Hamstrings',
    secondaryMuscles: [],
    instructions: [
      'Position yourself on the leg curl machine',
      'Curl legs by bending knees and contracting hamstrings',
      'Squeeze at peak contraction',
      'Lower with controlled eccentric',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Romanian Deadlift',
    variations: [
      eq('Barbell'),
      eq('Dumbbell'),
      kb,
      { name: 'Single-Leg Dumbbell', equipment: ['Dumbbell'] },
      band,
    ],
    primaryMuscle: 'Hamstrings',
    secondaryMuscles: ['Glutes', 'Back'],
    instructions: [
      'Hold weight in front of thighs, feet hip-width',
      'Push hips back while maintaining slight knee bend',
      'Lower weight along legs keeping back flat',
      'Feel stretch in hamstrings, then return to standing',
      'Drive hips forward at the top',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Hip Thrust',
    variations: [
      { name: 'Barbell', equipment: ['Barbell', 'Bench'] },
      { name: 'Single-Leg', equipment: ['Bodyweight', 'Bench'] },
      { name: 'Machine', equipment: ['Hip Thrust Machine'] },
      { name: 'Banded', equipment: ['Resistance Band', 'Bench'] },
      { name: 'Dumbbell', equipment: ['Dumbbell', 'Bench'] },
    ],
    primaryMuscle: 'Hamstrings',
    secondaryMuscles: ['Glutes'],
    instructions: [
      'Sit on floor with upper back against bench, barbell across hips',
      'Drive through heels to raise hips toward ceiling',
      'Squeeze glutes at top position',
      'Lower with control, maintaining tension',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Glute-Ham Raise',
    variations: [
      { name: 'Machine', equipment: ['Glute-Ham Developer'] },
      { name: 'Banded', equipment: ['Resistance Band'] },
      { name: 'Assisted', equipment: ['Glute-Ham Developer'] },
    ],
    primaryMuscle: 'Hamstrings',
    secondaryMuscles: ['Glutes', 'Back'],
    instructions: [
      'Position yourself on GHD with feet secured',
      'Lower body while keeping back straight',
      'Pull yourself back up using hamstrings',
      'Control the movement throughout',
    ],
    difficulty: 'ADVANCED',
  },
  {
    baseName: 'Pull-Through',
    variations: [
      { name: 'Cable', equipment: ['Cable Machine'] },
      band,
      kb,
    ],
    primaryMuscle: 'Hamstrings',
    secondaryMuscles: ['Glutes'],
    instructions: [
      'Stand facing away from cable, handle between legs',
      'Hinge forward at hips reaching back through legs',
      'Drive hips forward to standing',
      'Squeeze glutes at lockout',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Swiss Ball Hamstring Curl',
    variations: [
      { name: 'Double-Leg', equipment: ['Swiss Ball'] },
      { name: 'Single-Leg', equipment: ['Swiss Ball'] },
    ],
    primaryMuscle: 'Hamstrings',
    secondaryMuscles: ['Glutes', 'Core'],
    instructions: [
      'Lie on back with heels on Swiss ball',
      'Bridge hips up, then curl ball toward you',
      'Extend legs back out while keeping hips elevated',
      'Keep core engaged throughout',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Nordic Hamstring Curl',
    variations: [
      { name: 'Bodyweight', equipment: ['Bodyweight'] },
      { name: 'Assisted Band', equipment: ['Bodyweight', 'Resistance Band'] },
    ],
    primaryMuscle: 'Hamstrings',
    secondaryMuscles: ['Glutes'],
    instructions: [
      'Kneel with feet secured under something sturdy',
      'Slowly lower body toward ground maintaining straight hips',
      'Use hamstrings to resist the descent',
      'Catch yourself with hands at bottom if needed',
      'Push back up or reset to starting position',
    ],
    difficulty: 'ADVANCED',
  },
  {
    baseName: 'Kettlebell Swing',
    variations: [
      { name: 'Standard', equipment: ['Kettlebell'] },
      { name: 'Single-Arm', equipment: ['Kettlebell'] },
      { name: 'Double', equipment: ['Kettlebell'] },
      { name: 'American', equipment: ['Kettlebell'] },
    ],
    primaryMuscle: 'Hamstrings',
    secondaryMuscles: ['Glutes', 'Core', 'Shoulders'],
    instructions: [
      'Stand with kettlebell on floor slightly ahead of you',
      'Hinge at hips, grip kettlebell with both hands',
      'Hike kettlebell back between legs',
      'Explosively drive hips forward to swing kettlebell',
      'Let kettlebell float up to chest height, then guide back down',
    ],
    difficulty: 'INTERMEDIATE',
  },

  // ═══════════════ LEGS - GLUTES ═══════════════
  {
    baseName: 'Glute Bridge',
    variations: [
      { name: 'Bodyweight', equipment: ['Bodyweight'] },
      { name: 'Barbell', equipment: ['Barbell'] },
      { name: 'Single-Leg', equipment: ['Bodyweight'] },
      { name: 'Banded', equipment: ['Resistance Band'] },
      { name: 'Dumbbell', equipment: ['Dumbbell'] },
      { name: 'Weighted Single-Leg', equipment: ['Dumbbell'] },
    ],
    primaryMuscle: 'Glutes',
    secondaryMuscles: ['Hamstrings', 'Core'],
    instructions: [
      'Lie on back with knees bent, feet flat on floor',
      'Drive through heels to lift hips toward ceiling',
      'Squeeze glutes hard at the top',
      'Lower with control, maintaining tension',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Hip Abduction',
    variations: [
      { name: 'Machine', equipment: ['Hip Abduction Machine'] },
      { name: 'Cable', equipment: ['Cable Machine'] },
      band,
      { name: 'Side-Lying', equipment: ['Bodyweight'] },
      { name: 'Standing Band', equipment: ['Resistance Band'] },
    ],
    primaryMuscle: 'Glutes',
    secondaryMuscles: ['Hips'],
    instructions: [
      'Position yourself in machine or with band around legs',
      'Push legs apart against resistance',
      'Squeeze glutes at full abduction',
      'Return to start with control',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Donkey Kick',
    variations: [
      { name: 'Bodyweight', equipment: ['Bodyweight'] },
      { name: 'Cable', equipment: ['Cable Machine'] },
      band,
      { name: 'Smith Machine', equipment: ['Smith Machine'] },
    ],
    primaryMuscle: 'Glutes',
    secondaryMuscles: ['Hamstrings'],
    instructions: [
      'Start on all fours with hands under shoulders',
      'Kick one leg back and up keeping knee bent at 90 degrees',
      'Squeeze glute at the top of the movement',
      'Return to start without touching knee to ground',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Clamshell',
    variations: [
      { name: 'Bodyweight', equipment: ['Bodyweight'] },
      band,
      { name: 'Side-Lying Weighted', equipment: ['Weight Plate'] },
    ],
    primaryMuscle: 'Glutes',
    secondaryMuscles: ['Hips'],
    instructions: [
      'Lie on side with knees bent at 45 degrees',
      'Keeping feet together, raise top knee',
      'Squeeze glute at the top',
      'Lower with control',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Fire Hydrant',
    variations: [
      { name: 'Bodyweight', equipment: ['Bodyweight'] },
      band,
    ],
    primaryMuscle: 'Glutes',
    secondaryMuscles: ['Hips', 'Core'],
    instructions: [
      'Start on all fours',
      'Lift one leg out to the side keeping knee bent',
      'Maintain 90-degree knee angle',
      'Squeeze glute at top, lower with control',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Cable Kickback',
    variations: [
      { name: 'Straight-Leg', equipment: ['Cable Machine'] },
      { name: 'Bent-Knee', equipment: ['Cable Machine'] },
      band,
    ],
    primaryMuscle: 'Glutes',
    secondaryMuscles: ['Hamstrings'],
    instructions: [
      'Attach ankle cuff to low cable',
      'Face the machine, hold on for support',
      'Kick leg back maintaining slight knee bend',
      'Squeeze glute at full extension',
      'Return with control',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Glute Kickback Machine',
    variations: [
      { name: 'Standard', equipment: ['Glute Kickback Machine'] },
      { name: 'Single-Leg', equipment: ['Glute Kickback Machine'] },
    ],
    primaryMuscle: 'Glutes',
    secondaryMuscles: ['Hamstrings'],
    instructions: [
      'Position yourself on glute kickback machine',
      'Push leg back and up against the resistance',
      'Squeeze glute at full extension',
      'Return to start with control',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Sumo Squat',
    variations: [
      { name: 'Dumbbell', equipment: ['Dumbbell'] },
      { name: 'Kettlebell', equipment: ['Kettlebell'] },
      { name: 'Barbell', equipment: ['Barbell'] },
      band,
    ],
    primaryMuscle: 'Glutes',
    secondaryMuscles: ['Quadriceps', 'Hamstrings'],
    instructions: [
      'Stand with feet wide, toes turned outward',
      'Hold weight at center of body',
      'Squat down keeping knees aligned with toes',
      'Drive through heels to return to standing',
      'Squeeze glutes at the top',
    ],
    difficulty: 'BEGINNER',
  },

  // ═══════════════ LEGS - CALVES ═══════════════
  {
    baseName: 'Standing Calf Raise',
    variations: [
      { name: 'Machine', equipment: ['Calf Raise Machine'] },
      { name: 'Smith Machine', equipment: ['Smith Machine', 'Weight Plate'] },
      { name: 'Dumbbell', equipment: ['Dumbbell'] },
      { name: 'Bodyweight', equipment: ['Bodyweight'] },
    ],
    primaryMuscle: 'Calves',
    secondaryMuscles: [],
    instructions: [
      'Stand with balls of feet on platform',
      'Lower heels below the platform level',
      'Raise onto toes as high as possible',
      'Hold peak contraction briefly',
      'Lower with controlled motion',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Seated Calf Raise',
    variations: [
      { name: 'Machine', equipment: ['Seated Calf Raise Machine'] },
      { name: 'Dumbbell on Knee', equipment: ['Dumbbell', 'Bench'] },
      { name: 'Barbell on Knee', equipment: ['Barbell', 'Bench'] },
    ],
    primaryMuscle: 'Calves',
    secondaryMuscles: [],
    instructions: [
      'Sit with weight resting on knees, balls of feet on platform',
      'Lower heels as far as comfortable',
      'Press up onto toes to full contraction',
      'Hold peak position for 1-2 seconds',
      'Lower under control',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Donkey Calf Raise',
    variations: [
      { name: 'Machine', equipment: ['Donkey Calf Raise Machine'] },
      { name: 'Partner-Assisted', equipment: ['Bodyweight'] },
    ],
    primaryMuscle: 'Calves',
    secondaryMuscles: [],
    instructions: [
      'Bend forward at hips supporting yourself',
      'Place balls of feet on platform edge',
      'Raise and lower heels through full range of motion',
      'Focus on the stretch at the bottom',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Single-Leg Calf Raise',
    variations: [
      { name: 'Bodyweight', equipment: ['Bodyweight'] },
      { name: 'Weighted', equipment: ['Dumbbell'] },
      { name: 'On Step', equipment: ['Bodyweight', 'Step'] },
    ],
    primaryMuscle: 'Calves',
    secondaryMuscles: [],
    instructions: [
      'Stand on one leg, hold support for balance',
      'Raise onto ball of foot as high as possible',
      'Hold and squeeze at the top',
      'Lower with control',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Tibia Raise',
    variations: [
      { name: 'Bodyweight Against Wall', equipment: ['Bodyweight'] },
      { name: 'Dumbbell', equipment: ['Dumbbell'] },
      { name: 'Machine', equipment: ['Tibia Machine'] },
    ],
    primaryMuscle: 'Calves',
    secondaryMuscles: ['Shins'],
    instructions: [
      'Stand with back against wall, feet out in front',
      'Raise toes toward shins',
      'Hold at peak contraction',
      'Lower with control',
    ],
    difficulty: 'BEGINNER',
  },

  // ═══════════════ CORE / ABS ═══════════════
  {
    baseName: 'Crunch',
    variations: [
      { name: 'Standard', equipment: ['Bodyweight'] },
      { name: 'Weighted', equipment: ['Weight Plate'] },
      { name: 'Cable', equipment: ['Cable Machine'] },
      { name: 'Machine', equipment: ['Ab Crunch Machine'] },
      { name: 'Bicycle', equipment: ['Bodyweight'] },
      { name: 'Reverse', equipment: ['Bodyweight'] },
      { name: 'Oblique', equipment: ['Bodyweight'] },
    ],
    primaryMuscle: 'Abs',
    secondaryMuscles: ['Obliques'],
    instructions: [
      'Lie on back with knees bent, hands behind head',
      'Curl shoulders off the ground using abdominal muscles',
      'Exhale at the top of the contraction',
      'Lower with control, keeping tension on abs',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Plank',
    variations: [
      { name: 'Standard', equipment: ['Bodyweight'] },
      { name: 'Side', equipment: ['Bodyweight'] },
      { name: 'Weighted', equipment: ['Bodyweight', 'Weight Plate'] },
      { name: 'Extended', equipment: ['Bodyweight'] },
      { name: 'On Swiss Ball', equipment: ['Swiss Ball'] },
    ],
    primaryMuscle: 'Abs',
    secondaryMuscles: ['Core', 'Shoulders'],
    instructions: [
      'Position yourself on forearms and toes',
      'Keep body in a straight line from head to heels',
      'Engage core and glutes throughout',
      'Hold position while breathing steadily',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Leg Raise',
    variations: [
      { name: 'Lying', equipment: ['Bodyweight'] },
      { name: 'Hanging', equipment: ['Pull-Up Bar'] },
      { name: 'Hanging Knee Raise', equipment: ['Pull-Up Bar'] },
      { name: 'Captain Chair', equipment: ['Captain Chair'] },
      { name: 'Weighted Lying', equipment: ['Bodyweight', 'Ankle Weights'] },
    ],
    primaryMuscle: 'Abs',
    secondaryMuscles: ['Hip Flexors'],
    instructions: [
      'Lie flat or hang with legs extended',
      'Raise legs keeping them straight or bent',
      'Use abs to lift, not momentum',
      'Lower with control without touching floor',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Russian Twist',
    variations: [
      { name: 'Bodyweight', equipment: ['Bodyweight'] },
      eq('Weight Plate'),
      medBall,
      eq('Dumbbell'),
    ],
    primaryMuscle: 'Abs',
    secondaryMuscles: ['Obliques'],
    instructions: [
      'Sit with knees bent, feet elevated or on floor',
      'Lean back slightly, hold weight at chest',
      'Rotate torso side to side in controlled motion',
      'Keep core tight throughout',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Mountain Climber',
    variations: [
      { name: 'Standard', equipment: ['Bodyweight'] },
      { name: 'Cross-Body', equipment: ['Bodyweight'] },
      { name: 'Slow', equipment: ['Bodyweight'] },
      { name: 'Slider', equipment: ['Sliders'] },
    ],
    primaryMuscle: 'Abs',
    secondaryMuscles: ['Core', 'Shoulders', 'Hip Flexors'],
    instructions: [
      'Start in push-up position',
      'Drive one knee toward chest alternating legs',
      'Keep hips low and core tight',
      'Maintain steady rhythm',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Cable Woodchop',
    variations: [
      { name: 'High-to-Low', equipment: ['Cable Machine'] },
      { name: 'Low-to-High', equipment: ['Cable Machine'] },
      band,
      medBall,
    ],
    primaryMuscle: 'Abs',
    secondaryMuscles: ['Obliques', 'Shoulders'],
    instructions: [
      'Stand side-on to cable with handle at appropriate height',
      'Pull cable diagonally across body rotating torso',
      'Keep arms relatively straight',
      'Return to start with control',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Dead Bug',
    variations: [
      { name: 'Standard', equipment: ['Bodyweight'] },
      { name: 'Weighted', equipment: ['Dumbbell'] },
      band,
    ],
    primaryMuscle: 'Abs',
    secondaryMuscles: ['Core'],
    instructions: [
      'Lie on back, arms extended toward ceiling, knees at 90 degrees',
      'Slowly extend opposite arm and leg toward floor',
      'Maintain lower back pressed into floor',
      'Return to start and repeat on other side',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Ab Wheel Rollout',
    variations: [
      { name: 'Ab Wheel', equipment: ['Ab Wheel'] },
      { name: 'Barbell', equipment: ['Barbell', 'Weight Plate'] },
      { name: 'Swiss Ball', equipment: ['Swiss Ball'] },
    ],
    primaryMuscle: 'Abs',
    secondaryMuscles: ['Core', 'Shoulders', 'Back'],
    instructions: [
      'Kneel on floor holding ab wheel in front',
      'Roll wheel forward extending body',
      'Go as far as you can while maintaining control',
      'Pull back to starting position using abs',
    ],
    difficulty: 'ADVANCED',
  },
  {
    baseName: 'Flutter Kick',
    variations: [
      { name: 'Standard', equipment: ['Bodyweight'] },
      { name: 'Weighted', equipment: ['Ankle Weights'] },
    ],
    primaryMuscle: 'Abs',
    secondaryMuscles: ['Hip Flexors'],
    instructions: [
      'Lie on back with legs extended, hands under glutes',
      'Lift legs slightly off ground',
      'Alternate kicking legs up and down in small motions',
      'Keep lower back pressed to floor',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'V-Up',
    variations: [
      { name: 'Standard', equipment: ['Bodyweight'] },
      { name: 'Weighted', equipment: ['Dumbbell'] },
      medBall,
    ],
    primaryMuscle: 'Abs',
    secondaryMuscles: ['Hip Flexors', 'Core'],
    instructions: [
      'Lie flat on back with arms extended overhead',
      'Simultaneously lift upper body and legs to form a V',
      'Reach hands toward feet at the top',
      'Lower with control back to starting position',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Toe Touch',
    variations: [
      { name: 'Standard', equipment: ['Bodyweight'] },
      { name: 'Weighted', equipment: ['Dumbbell'] },
    ],
    primaryMuscle: 'Abs',
    secondaryMuscles: ['Core'],
    instructions: [
      'Lie on back with legs extended vertically',
      'Reach up to touch toes lifting shoulders off ground',
      'Use abs to crunch, do not pull on neck',
      'Lower with control',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Pallof Press',
    variations: [
      { name: 'Cable', equipment: ['Cable Machine'] },
      band,
      { name: 'Kneeling Cable', equipment: ['Cable Machine'] },
    ],
    primaryMuscle: 'Abs',
    secondaryMuscles: ['Core', 'Obliques'],
    instructions: [
      'Stand side-on to cable, hold handle at chest',
      'Press handle straight out in front of you',
      'Resist rotation, hold extended position',
      'Return to chest and repeat',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Hollow Body Hold',
    variations: [
      { name: 'Standard', equipment: ['Bodyweight'] },
      { name: 'Rocking', equipment: ['Bodyweight'] },
      { name: 'Weighted', equipment: ['Weight Plate'] },
    ],
    primaryMuscle: 'Abs',
    secondaryMuscles: ['Core'],
    instructions: [
      'Lie on back, extend arms overhead and legs straight',
      'Lift shoulders and legs slightly off ground',
      'Press lower back into floor',
      'Hold the hollow position keeping tension',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'L-Sit',
    variations: [
      { name: 'On Parallettes', equipment: ['Parallettes'] },
      { name: 'On Floor', equipment: ['Bodyweight'] },
      { name: 'Hanging', equipment: ['Pull-Up Bar'] },
    ],
    primaryMuscle: 'Abs',
    secondaryMuscles: ['Hip Flexors', 'Triceps', 'Shoulders'],
    instructions: [
      'Support yourself on parallettes or floor with locked arms',
      'Lift legs straight out to parallel with floor',
      'Hold the L position engaging core fully',
      'Breathe steadily throughout the hold',
    ],
    difficulty: 'ADVANCED',
  },
  {
    baseName: 'Side Bend',
    variations: [
      eq('Dumbbell'),
      { name: 'Cable', equipment: ['Cable Machine'] },
      { name: 'Kettlebell', equipment: ['Kettlebell'] },
    ],
    primaryMuscle: 'Abs',
    secondaryMuscles: ['Obliques'],
    instructions: [
      'Stand tall holding weight in one hand',
      'Bend sideways at the waist toward the weight',
      'Use obliques to return to upright',
      'Do not lean forward, keep motion in coronal plane',
    ],
    difficulty: 'BEGINNER',
  },

  // ═══════════════ FULL BODY / COMPOUND ═══════════════
  {
    baseName: 'Clean and Press',
    variations: [
      { name: 'Barbell', equipment: ['Barbell'] },
      eq('Dumbbell'),
      kb,
      { name: 'Hang Clean', equipment: ['Barbell'] },
      { name: 'Power Clean', equipment: ['Barbell'] },
    ],
    primaryMuscle: 'Full Body',
    secondaryMuscles: ['Shoulders', 'Legs', 'Back'],
    instructions: [
      'Start with weight on floor, grip slightly wider than shoulders',
      'Pull weight explosively to shoulders (clean)',
      'Dip and drive weight overhead (press)',
      'Lower with control and reset',
    ],
    difficulty: 'ADVANCED',
  },
  {
    baseName: 'Burpee',
    variations: [
      { name: 'Standard', equipment: ['Bodyweight'] },
      { name: 'With Push-Up', equipment: ['Bodyweight'] },
      { name: 'With Dumbbell', equipment: ['Dumbbell'] },
      { name: 'Box Jump Burpee', equipment: ['Bodyweight', 'Box'] },
    ],
    primaryMuscle: 'Full Body',
    secondaryMuscles: ['Legs', 'Chest', 'Core'],
    instructions: [
      'Start standing, drop into squat position',
      'Place hands on ground, kick feet back to plank',
      'Perform push-up (optional)',
      'Jump feet back to squat, explosively jump up',
      'Land softly and repeat',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Thruster',
    variations: [
      { name: 'Barbell', equipment: ['Barbell'] },
      eq('Dumbbell'),
      kb,
      medBall,
    ],
    primaryMuscle: 'Full Body',
    secondaryMuscles: ['Quadriceps', 'Shoulders', 'Glutes'],
    instructions: [
      'Hold weight at shoulder level in front rack position',
      'Squat down to proper depth',
      'Drive up explosively, using momentum to press overhead',
      'Lower weight back to shoulders and repeat',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Man Maker',
    variations: [
      eq('Dumbbell'),
    ],
    primaryMuscle: 'Full Body',
    secondaryMuscles: ['Chest', 'Back', 'Legs', 'Shoulders'],
    instructions: [
      'Start in push-up position gripping dumbbells',
      'Perform push-up, then row each dumbbell',
      'Jump feet forward, clean dumbbells to shoulders',
      'Press dumbbells overhead',
      'Return to start position',
    ],
    difficulty: 'ADVANCED',
  },
  {
    baseName: 'Turkish Get-Up',
    variations: [
      kb,
      eq('Dumbbell'),
    ],
    primaryMuscle: 'Full Body',
    secondaryMuscles: ['Shoulders', 'Core', 'Glutes', 'Legs'],
    instructions: [
      'Lie on back holding kettlebell overhead with one arm',
      'Brace core and rise to seated position',
      'Sweep leg through to kneeling position',
      'Stand up while keeping weight locked out overhead',
      'Reverse the movement to return to starting position',
    ],
    difficulty: 'ADVANCED',
  },
  {
    baseName: 'Snatch',
    variations: [
      { name: 'Barbell', equipment: ['Barbell'] },
      eq('Dumbbell'),
      kb,
      { name: 'Hang Snatch', equipment: ['Barbell'] },
    ],
    primaryMuscle: 'Full Body',
    secondaryMuscles: ['Shoulders', 'Back', 'Legs'],
    instructions: [
      'Start with wide grip on barbell at floor',
      'Explosively pull bar upward',
      'Drop under the bar catching overhead in squat position',
      'Stand up with weight locked overhead',
      'Lower bar with control',
    ],
    difficulty: 'ADVANCED',
  },
  {
    baseName: 'Bear Crawl',
    variations: [
      { name: 'Forward', equipment: ['Bodyweight'] },
      { name: 'Backward', equipment: ['Bodyweight'] },
      { name: 'Lateral', equipment: ['Bodyweight'] },
      band,
    ],
    primaryMuscle: 'Full Body',
    secondaryMuscles: ['Shoulders', 'Core', 'Legs'],
    instructions: [
      'Start on all fours with knees slightly off ground',
      'Move forward by advancing opposite hand and foot',
      'Maintain low position with back flat',
      'Keep core engaged throughout',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Farmer Carry',
    variations: [
      eq('Dumbbell'),
      kb,
      { name: 'Trap Bar', equipment: ['Trap Bar'] },
      { name: 'Single-Arm', equipment: ['Dumbbell'] },
    ],
    primaryMuscle: 'Full Body',
    secondaryMuscles: ['Forearms', 'Shoulders', 'Core', 'Traps'],
    instructions: [
      'Grip heavy dumbbells at sides',
      'Stand tall with shoulders back',
      'Walk with short, controlled steps',
      'Maintain upright posture throughout',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Battle Rope',
    variations: [
      { name: 'Alternating Waves', equipment: ['Battle Ropes'] },
      { name: 'Double Waves', equipment: ['Battle Ropes'] },
      { name: 'Slam', equipment: ['Battle Ropes'] },
      { name: 'Side-to-Side', equipment: ['Battle Ropes'] },
    ],
    primaryMuscle: 'Full Body',
    secondaryMuscles: ['Shoulders', 'Core', 'Forearms'],
    instructions: [
      'Stand facing anchor point holding rope ends',
      'Assume athletic stance with slight knee bend',
      'Create waves by rapidly moving arms up and down',
      'Maintain rhythm for the prescribed time',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Sled Push',
    variations: [
      { name: 'Forward', equipment: ['Sled'] },
      { name: 'Backward Drag', equipment: ['Sled'] },
      { name: 'Lateral', equipment: ['Sled'] },
    ],
    primaryMuscle: 'Full Body',
    secondaryMuscles: ['Quadriceps', 'Glutes', 'Core'],
    instructions: [
      'Position weight on sled, grip handles',
      'Drive sled forward with powerful strides',
      'Maintain forward lean and core tension',
      'Push for prescribed distance',
    ],
    difficulty: 'INTERMEDIATE',
  },

  // ═══════════════ CARDIO ═══════════════
  {
    baseName: 'Running',
    variations: [
      { name: 'Outdoor', equipment: ['None'] },
      { name: 'Treadmill', equipment: ['Treadmill'] },
      { name: 'Trail', equipment: ['None'] },
    ],
    primaryMuscle: 'Cardio',
    secondaryMuscles: ['Legs', 'Core'],
    instructions: [
      'Start with a 5-minute warm-up walk or light jog',
      'Maintain steady pace appropriate for your fitness level',
      'Focus on rhythmic breathing',
      'Cool down with 5 minutes of walking',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Cycling',
    variations: [
      { name: 'Outdoor', equipment: ['Bicycle'] },
      { name: 'Stationary', equipment: ['Stationary Bike'] },
      { name: 'Spin Class', equipment: ['Spin Bike'] },
    ],
    primaryMuscle: 'Cardio',
    secondaryMuscles: ['Quadriceps', 'Hamstrings', 'Calves'],
    instructions: [
      'Adjust seat height so knee is slightly bent at bottom of pedal stroke',
      'Start with moderate resistance and cadence',
      'Maintain consistent RPM throughout session',
      'Cool down with light spinning for 5 minutes',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Jumping Jack',
    variations: [
      { name: 'Standard', equipment: ['None'] },
      { name: 'Cross', equipment: ['None'] },
      { name: 'Squat Jack', equipment: ['None'] },
    ],
    primaryMuscle: 'Cardio',
    secondaryMuscles: ['Legs', 'Shoulders'],
    instructions: [
      'Stand with feet together, arms at sides',
      'Jump while spreading legs and raising arms overhead',
      'Jump back to starting position',
      'Maintain steady rhythm throughout',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Rowing',
    variations: [
      { name: 'Machine', equipment: ['Rowing Machine'] },
      { name: 'Outdoor', equipment: ['Rowing Shell'] },
    ],
    primaryMuscle: 'Cardio',
    secondaryMuscles: ['Back', 'Legs', 'Shoulders'],
    instructions: [
      'Sit on rower, strap feet in securely',
      'Grip handle with overhand grip',
      'Drive with legs first, then pull with arms',
      'Recover in reverse order: arms, body, legs',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Jump Rope',
    variations: [
      { name: 'Standard', equipment: ['Jump Rope'] },
      { name: 'High Knees', equipment: ['Jump Rope'] },
      { name: 'Double Under', equipment: ['Jump Rope'] },
    ],
    primaryMuscle: 'Cardio',
    secondaryMuscles: ['Calves', 'Shoulders', 'Core'],
    instructions: [
      'Hold rope handles at hip level',
      'Keep elbows close to sides',
      'Jump only high enough to clear the rope',
      'Land softly on balls of feet',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'High Knees',
    variations: [
      { name: 'Standing', equipment: ['None'] },
      { name: 'Walking', equipment: ['None'] },
    ],
    primaryMuscle: 'Cardio',
    secondaryMuscles: ['Hip Flexors', 'Core'],
    instructions: [
      'Stand in place or walk forward',
      'Drive knees up toward chest alternately',
      'Pump arms in rhythm with legs',
      'Maintain upright posture',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Stair Climbing',
    variations: [
      { name: 'Machine', equipment: ['Stair Climber'] },
      { name: 'Outdoor Stairs', equipment: ['None'] },
    ],
    primaryMuscle: 'Cardio',
    secondaryMuscles: ['Glutes', 'Quadriceps', 'Calves'],
    instructions: [
      'Start at a comfortable pace',
      'Maintain upright posture, avoid leaning on rails',
      'Step fully onto each step',
      'Gradually increase pace as you warm up',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Elliptical',
    variations: [
      { name: 'Standard', equipment: ['Elliptical Machine'] },
      { name: 'High Resistance', equipment: ['Elliptical Machine'] },
    ],
    primaryMuscle: 'Cardio',
    secondaryMuscles: ['Legs', 'Shoulders'],
    instructions: [
      'Step onto pedals and grip handles',
      'Begin pedaling in a smooth, elliptical motion',
      'Adjust resistance and incline as needed',
      'Maintain consistent pace throughout session',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Swimming',
    variations: [
      { name: 'Freestyle', equipment: ['None'] },
      { name: 'Breaststroke', equipment: ['None'] },
      { name: 'Backstroke', equipment: ['None'] },
    ],
    primaryMuscle: 'Cardio',
    secondaryMuscles: ['Full Body'],
    instructions: [
      'Warm up with a few easy laps',
      'Choose stroke and maintain steady pace',
      'Focus on breathing technique for your stroke',
      'Cool down with easy swimming for 2-3 laps',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Box Jump',
    variations: [
      { name: 'Standard', equipment: ['Box'] },
      { name: 'Seated', equipment: ['Box'] },
      { name: 'Lateral', equipment: ['Box'] },
    ],
    primaryMuscle: 'Cardio',
    secondaryMuscles: ['Quadriceps', 'Glutes', 'Calves'],
    instructions: [
      'Stand facing box with feet shoulder-width',
      'Dip slightly then explosively jump onto box',
      'Land softly with both feet on box',
      'Step down carefully and repeat',
    ],
    difficulty: 'INTERMEDIATE',
  },

  // ═══════════════ MOBILITY / FLEXIBILITY ═══════════════
  {
    baseName: 'Hip Flexor Stretch',
    variations: [
      { name: 'Kneeling', equipment: ['Bodyweight'] },
      { name: 'Standing', equipment: ['Bodyweight'] },
      { name: 'Lying', equipment: ['Bodyweight'] },
      band,
    ],
    primaryMuscle: 'Mobility',
    secondaryMuscles: ['Hip Flexors', 'Quadriceps'],
    instructions: [
      'Kneel on one knee with other foot forward',
      'Push hips forward gently',
      'Hold stretch for 20-30 seconds',
      'Breathe deeply and relax into stretch',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Hamstring Stretch',
    variations: [
      { name: 'Seated Forward Fold', equipment: ['Bodyweight'] },
      { name: 'Standing Forward Fold', equipment: ['Bodyweight'] },
      { name: 'Lying Strap', equipment: ['Strap'] },
      band,
    ],
    primaryMuscle: 'Mobility',
    secondaryMuscles: ['Hamstrings'],
    instructions: [
      'Sit with legs extended or stand hinging forward',
      'Reach toward feet while keeping back straight',
      'Hold stretch for 20-30 seconds',
      'Do not bounce, breathe deeply',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Quad Stretch',
    variations: [
      { name: 'Standing', equipment: ['Bodyweight'] },
      { name: 'Side-Lying', equipment: ['Bodyweight'] },
    ],
    primaryMuscle: 'Mobility',
    secondaryMuscles: ['Quadriceps'],
    instructions: [
      'Stand on one leg, bend other knee bringing heel to glute',
      'Grip ankle and gently pull',
      'Keep knees together, push hips forward slightly',
      'Hold for 20-30 seconds per leg',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Cat-Cow Stretch',
    variations: [
      { name: 'Tabletop', equipment: ['Bodyweight'] },
      { name: 'Seated', equipment: ['Bodyweight'] },
    ],
    primaryMuscle: 'Mobility',
    secondaryMuscles: ['Back', 'Core'],
    instructions: [
      'Start on all fours with hands under shoulders',
      'Arch back upward (cat) tucking chin',
      'Drop belly and lift head (cow)',
      'Flow smoothly between positions with breath',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Shoulder Dislocates',
    variations: [
      { name: 'With PVC Pipe', equipment: ['PVC Pipe'] },
      band,
      { name: 'With Strap', equipment: ['Strap'] },
    ],
    primaryMuscle: 'Mobility',
    secondaryMuscles: ['Shoulders', 'Chest'],
    instructions: [
      'Hold pipe or band with wide grip in front',
      'Raise overhead and rotate behind you',
      'Keep arms straight throughout',
      'Return to front via same path',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Child Pose',
    variations: [
      { name: 'Standard', equipment: ['Bodyweight'] },
      { name: 'Extended', equipment: ['Bodyweight'] },
    ],
    primaryMuscle: 'Mobility',
    secondaryMuscles: ['Back', 'Shoulders'],
    instructions: [
      'Kneel on floor touching big toes together',
      'Sit back on heels, fold forward',
      'Extend arms forward or alongside body',
      'Breathe deeply, hold for 30+ seconds',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Pigeon Pose',
    variations: [
      { name: 'Standard', equipment: ['Bodyweight'] },
      { name: 'Reclining', equipment: ['Bodyweight'] },
    ],
    primaryMuscle: 'Mobility',
    secondaryMuscles: ['Glutes', 'Hips'],
    instructions: [
      'From downward dog, bring one knee forward behind wrist',
      'Extend opposite leg back',
      'Square hips to the front',
      'Hold position breathing deeply',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Thoracic Extension',
    variations: [
      foam,
      { name: 'Chair', equipment: ['Chair'] },
      { name: 'Floor', equipment: ['Bodyweight'] },
    ],
    primaryMuscle: 'Mobility',
    secondaryMuscles: ['Back'],
    instructions: [
      'Place foam roller perpendicular to spine at upper back',
      'Support head with hands',
      'Gently extend back over the roller',
      'Hold briefly then move roller to different segment',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Ankle Mobility Drill',
    variations: [
      { name: 'Knee-to-Wall', equipment: ['Bodyweight'] },
      band,
    ],
    primaryMuscle: 'Mobility',
    secondaryMuscles: ['Calves', 'Ankles'],
    instructions: [
      'Face wall, place one foot a few inches away',
      'Drive knee forward to touch wall without lifting heel',
      'Move foot progressively farther from wall',
      'Repeat for prescribed reps',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Downward Dog',
    variations: [
      { name: 'Standard', equipment: ['Bodyweight'] },
      { name: 'Pedaling', equipment: ['Bodyweight'] },
    ],
    primaryMuscle: 'Mobility',
    secondaryMuscles: ['Hamstrings', 'Shoulders', 'Calves'],
    instructions: [
      'Start on all fours, push hips up and back',
      'Press heels toward floor, straighten legs',
      'Relax head between arms',
      'Hold and breathe deeply',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Cobra Stretch',
    variations: [
      { name: 'Standard', equipment: ['Bodyweight'] },
      { name: 'Sphinx', equipment: ['Bodyweight'] },
    ],
    primaryMuscle: 'Mobility',
    secondaryMuscles: ['Abs', 'Chest'],
    instructions: [
      'Lie face down with hands under shoulders',
      'Press upper body up keeping hips on floor',
      'Look slightly upward',
      'Hold and breathe into the stretch',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'IT Band Stretch',
    variations: [
      { name: 'Standing', equipment: ['Bodyweight'] },
      { name: 'Side-Lying', equipment: ['Bodyweight'] },
      foam,
    ],
    primaryMuscle: 'Mobility',
    secondaryMuscles: ['IT Band', 'Hips'],
    instructions: [
      'Cross one leg behind the other',
      'Lean sideways toward the front leg',
      'Reach arm overhead for deeper stretch',
      'Hold 20-30 seconds per side',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Neck Stretch',
    variations: [
      { name: 'Forward/Backward', equipment: ['Bodyweight'] },
      { name: 'Lateral', equipment: ['Bodyweight'] },
      { name: 'Rotation', equipment: ['Bodyweight'] },
    ],
    primaryMuscle: 'Mobility',
    secondaryMuscles: ['Neck', 'Traps'],
    instructions: [
      'Sit or stand with good posture',
      'Gently tilt head in desired direction',
      'Use hand for light assistance if needed',
      'Hold 15-20 seconds, never force the stretch',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Calf Stretch',
    variations: [
      { name: 'Wall Push', equipment: ['Bodyweight'] },
      { name: 'Step Edge', equipment: ['Step'] },
      { name: 'Downward Dog', equipment: ['Bodyweight'] },
    ],
    primaryMuscle: 'Mobility',
    secondaryMuscles: ['Calves', 'Achilles'],
    instructions: [
      'Place hands on wall, step one foot back',
      'Keep back leg straight, heel on ground',
      'Lean forward until stretch is felt in calf',
      'Hold 20-30 seconds per leg',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Lat Stretch',
    variations: [
      { name: 'Doorway', equipment: ['Bodyweight'] },
      { name: 'Kneeling', equipment: ['Bodyweight'] },
      { name: 'Standing Overhead', equipment: ['Bodyweight'] },
    ],
    primaryMuscle: 'Mobility',
    secondaryMuscles: ['Back', 'Shoulders'],
    instructions: [
      'Hold onto secure object with both hands',
      'Sit back and let body weight create stretch',
      'Feel stretch through lats and upper back',
      'Hold 20-30 seconds',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Tricep Stretch',
    variations: [
      { name: 'Overhead', equipment: ['Bodyweight'] },
      { name: 'Towel Assisted', equipment: ['Towel'] },
    ],
    primaryMuscle: 'Mobility',
    secondaryMuscles: ['Triceps', 'Shoulders'],
    instructions: [
      'Raise one arm overhead, bend elbow',
      'Use opposite hand to gently pull elbow',
      'Reach hand down spine',
      'Hold 20-30 seconds per arm',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Chest Stretch',
    variations: [
      { name: 'Doorway', equipment: ['Bodyweight'] },
      { name: 'Behind-Back Clasp', equipment: ['Bodyweight'] },
      band,
    ],
    primaryMuscle: 'Mobility',
    secondaryMuscles: ['Chest', 'Shoulders'],
    instructions: [
      'Place forearms on doorframe at shoulder height',
      'Gently lean forward through the doorway',
      'Feel stretch across chest and front shoulders',
      'Hold 20-30 seconds',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Wrist Stretch',
    variations: [
      { name: 'Extension', equipment: ['Bodyweight'] },
      { name: 'Flexion', equipment: ['Bodyweight'] },
      { name: 'Prayer Stretch', equipment: ['Bodyweight'] },
    ],
    primaryMuscle: 'Mobility',
    secondaryMuscles: ['Forearms', 'Wrists'],
    instructions: [
      'Extend arm forward, palm up or down',
      'Use opposite hand to gently pull fingers',
      'Hold 15-20 seconds per position',
      'Never force beyond comfortable range',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Hip Circle',
    variations: [
      { name: 'Standing', equipment: ['Bodyweight'] },
      { name: 'Tabletop', equipment: ['Bodyweight'] },
    ],
    primaryMuscle: 'Mobility',
    secondaryMuscles: ['Hips', 'Lower Back'],
    instructions: [
      'Stand on one leg or be on all fours',
      'Circle the lifted leg in large controlled circles',
      'Complete reps in both directions',
      'Maintain balance and control',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Glute Stretch',
    variations: [
      { name: 'Figure-4 Lying', equipment: ['Bodyweight'] },
      { name: 'Seated Figure-4', equipment: ['Bodyweight'] },
      { name: 'Knee-to-Chest', equipment: ['Bodyweight'] },
    ],
    primaryMuscle: 'Mobility',
    secondaryMuscles: ['Glutes', 'Hips'],
    instructions: [
      'Lie on back, cross one ankle over opposite knee',
      'Grip behind the thigh and pull toward chest',
      'Hold stretch 20-30 seconds',
      'Repeat on other side',
    ],
    difficulty: 'BEGINNER',
  },

  // ═══════════════ BODYWEIGHT ONLY ═══════════════
  {
    baseName: 'Bodyweight Squat',
    variations: [
      { name: 'Standard', equipment: ['Bodyweight'] },
      { name: 'Prisoner', equipment: ['Bodyweight'] },
      { name: 'Jump Squat', equipment: ['Bodyweight'] },
    ],
    primaryMuscle: 'Quadriceps',
    secondaryMuscles: ['Glutes', 'Hamstrings', 'Core'],
    instructions: [
      'Stand with feet shoulder-width apart',
      'Lower body by bending knees and hips',
      'Keep chest up, back straight',
      'Go as deep as comfortable, then drive up',
      'Arms can be extended forward for balance',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Inchworm',
    variations: [
      { name: 'Standard', equipment: ['Bodyweight'] },
      { name: 'With Push-Up', equipment: ['Bodyweight'] },
    ],
    primaryMuscle: 'Core',
    secondaryMuscles: ['Shoulders', 'Hamstrings'],
    instructions: [
      'Stand tall, bend forward touching the ground',
      'Walk hands forward to push-up position',
      'Walk feet forward to meet hands',
      'Stand back up and repeat',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Superman',
    variations: [
      { name: 'Standard', equipment: ['Bodyweight'] },
      { name: 'Alternating', equipment: ['Bodyweight'] },
      { name: 'Pulse', equipment: ['Bodyweight'] },
    ],
    primaryMuscle: 'Back',
    secondaryMuscles: ['Glutes', 'Shoulders'],
    instructions: [
      'Lie face down with arms and legs extended',
      'Simultaneously lift arms, chest, and legs off floor',
      'Hold position briefly at the top',
      'Lower with control',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Bird Dog',
    variations: [
      { name: 'Standard', equipment: ['Bodyweight'] },
      { name: 'With Hold', equipment: ['Bodyweight'] },
    ],
    primaryMuscle: 'Core',
    secondaryMuscles: ['Back', 'Glutes'],
    instructions: [
      'Start on all fours with neutral spine',
      'Extend opposite arm and leg simultaneously',
      'Keep hips square to the ground',
      'Hold briefly, then return to start',
      'Alternate sides',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Squat Thrust',
    variations: [
      { name: 'Standard', equipment: ['Bodyweight'] },
      { name: 'With Tuck Jump', equipment: ['Bodyweight'] },
    ],
    primaryMuscle: 'Full Body',
    secondaryMuscles: ['Legs', 'Core', 'Shoulders'],
    instructions: [
      'Stand tall, squat down placing hands on ground',
      'Kick feet back to plank position',
      'Jump feet back to hands',
      'Stand up and repeat',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Glute Bridge March',
    variations: [
      { name: 'Standard', equipment: ['Bodyweight'] },
      { name: 'Single-Leg Hold', equipment: ['Bodyweight'] },
    ],
    primaryMuscle: 'Glutes',
    secondaryMuscles: ['Hamstrings', 'Core'],
    instructions: [
      'Lie on back with knees bent, feet flat',
      'Bridge hips up toward ceiling',
      'Alternately lift one knee toward chest',
      'Keep hips level and elevated throughout',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Frog Pump',
    variations: [
      { name: 'Standard', equipment: ['Bodyweight'] },
      { name: 'Single-Leg', equipment: ['Bodyweight'] },
    ],
    primaryMuscle: 'Glutes',
    secondaryMuscles: ['Hips'],
    instructions: [
      'Lie on back, soles of feet together, knees wide',
      'Thrust hips upward squeezing glutes',
      'Lower with control and repeat',
      'Focus on glute contraction at the top',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Pike Push-Up',
    variations: [
      { name: 'Standard', equipment: ['Bodyweight'] },
      { name: 'Feet Elevated', equipment: ['Bodyweight', 'Bench'] },
    ],
    primaryMuscle: 'Shoulders',
    secondaryMuscles: ['Triceps', 'Chest'],
    instructions: [
      'Start in downward dog position',
      'Lower head toward ground by bending elbows',
      'Push back up to starting position',
      'Keep hips high throughout',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Side Plank',
    variations: [
      { name: 'Standard', equipment: ['Bodyweight'] },
      { name: 'With Leg Raise', equipment: ['Bodyweight'] },
      { name: 'With Rotation', equipment: ['Bodyweight'] },
    ],
    primaryMuscle: 'Obliques',
    secondaryMuscles: ['Core', 'Shoulders'],
    instructions: [
      'Lie on side, prop up on forearm',
      'Stack feet or stagger for stability',
      'Lift hips to form straight line',
      'Hold position maintaining tension',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Reverse Snow Angel',
    variations: [
      { name: 'Standard', equipment: ['Bodyweight'] },
    ],
    primaryMuscle: 'Back',
    secondaryMuscles: ['Shoulders'],
    instructions: [
      'Lie face down with arms at sides',
      'Lift chest and arms off floor',
      'Sweep arms overhead in arc motion',
      'Return arms to sides and lower',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Tuck Hold',
    variations: [
      { name: 'Seated', equipment: ['Bodyweight'] },
      { name: 'Lying', equipment: ['Bodyweight'] },
    ],
    primaryMuscle: 'Abs',
    secondaryMuscles: ['Hip Flexors'],
    instructions: [
      'Sit on floor, lean back slightly',
      'Pull knees toward chest',
      'Hold position with feet off ground',
      'Maintain balance with core engaged',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Crab Walk',
    variations: [
      { name: 'Forward', equipment: ['Bodyweight'] },
      { name: 'Backward', equipment: ['Bodyweight'] },
      { name: 'Lateral', equipment: ['Bodyweight'] },
    ],
    primaryMuscle: 'Full Body',
    secondaryMuscles: ['Triceps', 'Shoulders', 'Core'],
    instructions: [
      'Sit on floor, place hands behind you, feet on ground',
      'Lift hips toward ceiling',
      'Walk forward/backward using hands and feet',
      'Keep hips elevated throughout',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Dive Bomber Push-Up',
    variations: [
      { name: 'Standard', equipment: ['Bodyweight'] },
    ],
    primaryMuscle: 'Chest',
    secondaryMuscles: ['Shoulders', 'Triceps', 'Back'],
    instructions: [
      'Start in downward dog, bend elbows lowering chest toward ground',
      'Scoop forward, arching back and looking up',
      'Reverse the motion to return',
      'Move in smooth, controlled arc',
    ],
    difficulty: 'ADVANCED',
  },
  {
    baseName: 'Sprinter Sit-Up',
    variations: [
      { name: 'Standard', equipment: ['Bodyweight'] },
    ],
    primaryMuscle: 'Abs',
    secondaryMuscles: ['Hip Flexors', 'Obliques'],
    instructions: [
      'Lie on back, arms and legs extended',
      'Sit up while bringing one knee to chest',
      'Opposite arm drives forward like sprinting',
      'Alternate sides with each rep',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Plank-to-Push-Up',
    variations: [
      { name: 'Standard', equipment: ['Bodyweight'] },
    ],
    primaryMuscle: 'Core',
    secondaryMuscles: ['Chest', 'Triceps', 'Shoulders'],
    instructions: [
      'Start in forearm plank position',
      'Push up one hand at a time to full push-up position',
      'Lower back down to forearms',
      'Alternate leading arm',
    ],
    difficulty: 'INTERMEDIATE',
  },

  // ═══════════════ BANDS / RESISTANCE ═══════════════
  {
    baseName: 'Banded Pull-Apart',
    variations: [
      { name: 'Standard', equipment: ['Resistance Band'] },
      { name: 'Overhead', equipment: ['Resistance Band'] },
    ],
    primaryMuscle: 'Back',
    secondaryMuscles: ['Shoulders'],
    instructions: [
      'Hold band with arms extended at shoulder height',
      'Pull band apart squeezing shoulder blades',
      'Return to start with control',
      'Keep arms straight throughout',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Banded Push-Up',
    variations: [
      { name: 'Standard', equipment: ['Bodyweight', 'Resistance Band'] },
      { name: 'Close-Grip', equipment: ['Bodyweight', 'Resistance Band'] },
    ],
    primaryMuscle: 'Chest',
    secondaryMuscles: ['Triceps', 'Shoulders'],
    instructions: [
      'Wrap band across back, hold ends under hands',
      'Perform push-up against band resistance',
      'Band adds resistance at the top of movement',
      'Control descent and explode up',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Banded Squat',
    variations: [
      { name: 'Standard', equipment: ['Resistance Band'] },
      { name: 'With Lateral Walk', equipment: ['Resistance Band'] },
      { name: 'Monster Walk', equipment: ['Resistance Band'] },
    ],
    primaryMuscle: 'Quadriceps',
    secondaryMuscles: ['Glutes', 'Hamstrings'],
    instructions: [
      'Place band around legs above knees or under feet',
      'Perform squat while maintaining outward tension on band',
      'Band increases glute activation',
      'Keep knees tracking over toes',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Banded Glute Bridge',
    variations: [
      { name: 'Standard', equipment: ['Resistance Band'] },
      { name: 'Single-Leg', equipment: ['Resistance Band'] },
      { name: 'Pulse', equipment: ['Resistance Band'] },
    ],
    primaryMuscle: 'Glutes',
    secondaryMuscles: ['Hamstrings'],
    instructions: [
      'Place band above knees, lie on back',
      'Bridge hips up while pressing knees outward',
      'Squeeze glutes at the top',
      'Lower with control maintaining band tension',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Banded Row',
    variations: [
      { name: 'Seated', equipment: ['Resistance Band'] },
      { name: 'Standing', equipment: ['Resistance Band'] },
      { name: 'Single-Arm', equipment: ['Resistance Band'] },
    ],
    primaryMuscle: 'Back',
    secondaryMuscles: ['Biceps'],
    instructions: [
      'Anchor band or sit with band around feet',
      'Pull band toward torso squeezing back muscles',
      'Return to start position with control',
      'Keep back straight throughout',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Banded Press',
    variations: [
      { name: 'Overhead', equipment: ['Resistance Band'] },
      { name: 'Chest Press', equipment: ['Resistance Band'] },
      { name: 'Shoulder Press', equipment: ['Resistance Band'] },
    ],
    primaryMuscle: 'Shoulders',
    secondaryMuscles: ['Triceps'],
    instructions: [
      'Anchor band behind you or stand on it',
      'Press band overhead or forward',
      'Control the eccentric phase',
      'Keep core braced',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Banded Lateral Walk',
    variations: [
      { name: 'Side Step', equipment: ['Resistance Band'] },
      { name: 'Diagonal Walk', equipment: ['Resistance Band'] },
      { name: 'Crossover Walk', equipment: ['Resistance Band'] },
    ],
    primaryMuscle: 'Glutes',
    secondaryMuscles: ['Hips'],
    instructions: [
      'Place band around ankles or above knees',
      'Assume athletic stance with slight knee bend',
      'Step laterally maintaining band tension',
      'Stay low and do not let feet come together',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Banded Plank',
    variations: [
      { name: 'With Row', equipment: ['Resistance Band'] },
      { name: 'With Leg Raise', equipment: ['Resistance Band'] },
    ],
    primaryMuscle: 'Core',
    secondaryMuscles: ['Back', 'Shoulders'],
    instructions: [
      'Place band around wrists or ankles while in plank',
      'Perform row or leg raise against band resistance',
      'Maintain stable plank position throughout',
      'Alternate sides',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Banded Good Morning',
    variations: [
      { name: 'Standard', equipment: ['Resistance Band'] },
      { name: 'Single-Leg', equipment: ['Resistance Band'] },
    ],
    primaryMuscle: 'Back',
    secondaryMuscles: ['Hamstrings', 'Glutes'],
    instructions: [
      'Stand on band with feet, band around back of neck',
      'Hinge forward at hips keeping back flat',
      'Return to standing by driving hips forward',
      'Maintain band tension throughout',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Banded Bicep Curl',
    variations: [
      { name: 'Standing', equipment: ['Resistance Band'] },
      { name: 'Seated Concentration', equipment: ['Resistance Band'] },
    ],
    primaryMuscle: 'Biceps',
    secondaryMuscles: ['Forearms'],
    instructions: [
      'Stand on band holding ends',
      'Curl hands toward shoulders',
      'Control the eccentric phase',
      'Squeeze biceps at the top',
    ],
    difficulty: 'BEGINNER',
  },

  // ═══════════════ KETTLEBELL ═══════════════
  {
    baseName: 'Kettlebell Clean',
    variations: [
      { name: 'Single-Arm', equipment: ['Kettlebell'] },
      { name: 'Double', equipment: ['Kettlebell'] },
      { name: 'Hang', equipment: ['Kettlebell'] },
    ],
    primaryMuscle: 'Full Body',
    secondaryMuscles: ['Shoulders', 'Glutes', 'Core'],
    instructions: [
      'Start with kettlebell between feet',
      'Hike kettlebell back between legs',
      'Pull kettlebell up to rack position at shoulder',
      'Catch softly in rack position',
      'Lower and repeat',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Kettlebell Snatch',
    variations: [
      { name: 'Single-Arm', equipment: ['Kettlebell'] },
      { name: 'Half-Snatch', equipment: ['Kettlebell'] },
    ],
    primaryMuscle: 'Full Body',
    secondaryMuscles: ['Shoulders', 'Back', 'Legs'],
    instructions: [
      'Swing kettlebell between legs',
      'Pull explosively upward',
      'Punch hand through and catch overhead',
      'Lock out arm fully',
      'Lower with control to swing position',
    ],
    difficulty: 'ADVANCED',
  },
  {
    baseName: 'Kettlebell Goblet Squat',
    variations: [
      { name: 'Standard', equipment: ['Kettlebell'] },
      { name: 'Pulse', equipment: ['Kettlebell'] },
      { name: 'Sumo Stance', equipment: ['Kettlebell'] },
      { name: 'Heels Elevated', equipment: ['Kettlebell', 'Weight Plate'] },
    ],
    primaryMuscle: 'Quadriceps',
    secondaryMuscles: ['Glutes', 'Core'],
    instructions: [
      'Hold kettlebell by horns at chest level',
      'Squat down keeping elbows inside knees',
      'Drive through heels to stand',
      'Maintain upright torso throughout',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Kettlebell Halo',
    variations: [
      { name: 'Standard', equipment: ['Kettlebell'] },
      { name: 'Reverse', equipment: ['Kettlebell'] },
    ],
    primaryMuscle: 'Shoulders',
    secondaryMuscles: ['Core'],
    instructions: [
      'Hold kettlebell upside down by horns at chest',
      'Circle kettlebell around head in one direction',
      'Keep core tight and torso still',
      'Reverse direction after prescribed reps',
    ],
    difficulty: 'BEGINNER',
  },
  {
    baseName: 'Kettlebell Windmill',
    variations: [
      { name: 'Standard', equipment: ['Kettlebell'] },
      { name: 'Bent-Knee', equipment: ['Kettlebell'] },
    ],
    primaryMuscle: 'Core',
    secondaryMuscles: ['Shoulders', 'Hamstrings'],
    instructions: [
      'Press kettlebell overhead with one arm',
      'Push hips to the side, hinging at waist',
      'Lower opposite hand toward ground',
      'Keep eyes on the kettlebell',
      'Return to standing under control',
    ],
    difficulty: 'ADVANCED',
  },
  {
    baseName: 'Kettlebell Dead Clean',
    variations: [
      { name: 'Single', equipment: ['Kettlebell'] },
      { name: 'Double', equipment: ['Kettlebell'] },
    ],
    primaryMuscle: 'Full Body',
    secondaryMuscles: ['Glutes', 'Back', 'Shoulders'],
    instructions: [
      'Deadlift kettlebell from floor',
      'Explosively pull to rack position',
      'Catch in front rack',
      'Return to floor and repeat',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Kettlebell Front Rack Carry',
    variations: [
      { name: 'Single', equipment: ['Kettlebell'] },
      { name: 'Double', equipment: ['Kettlebell'] },
    ],
    primaryMuscle: 'Core',
    secondaryMuscles: ['Shoulders', 'Back'],
    instructions: [
      'Clean kettlebell(s) to front rack position',
      'Keep core braced and torso upright',
      'Walk for distance while maintaining position',
      'Breathe normally throughout',
    ],
    difficulty: 'INTERMEDIATE',
  },
  {
    baseName: 'Kettlebell Row',
    variations: [
      { name: 'Single-Arm Bent-Over', equipment: ['Kettlebell'] },
      { name: 'Double Bent-Over', equipment: ['Kettlebell'] },
      { name: 'Gorilla Row', equipment: ['Kettlebell'] },
      { name: 'Plank Row', equipment: ['Kettlebell'] },
    ],
    primaryMuscle: 'Back',
    secondaryMuscles: ['Biceps', 'Core'],
    instructions: [
      'Hinge forward at hips with flat back',
      'Pull kettlebell to hip, squeezing back muscles',
      'Lower with control',
      'Alternate sides or perform bilateral',
    ],
    difficulty: 'INTERMEDIATE',
  },
];

// ──────────────────────────────────────────────
// GENERATOR
// ──────────────────────────────────────────────

interface GeneratedExercise {
  name: string;
  description: string;
  muscleGroups: string[];
  equipment: string[];
  instructions: string[];
  videoUrl: string;
  difficulty: Difficulty;
  isCustom: boolean;
}

function generateExercises(): GeneratedExercise[] {
  const exercises: GeneratedExercise[] = [];

  for (const template of templates) {
    const primary = template.primaryMuscle;
    const secondary = template.secondaryMuscles;
    const allMuscles = [primary, ...secondary];

    for (const variation of template.variations) {
      const exerciseName = `${variation.name} ${template.baseName}`.trim();

      // Build muscle groups — filter out generic categories for specific exercises
      const muscleGroups = allMuscles.filter(
        (m) => !['Full Body', 'Cardio', 'Mobility'].includes(m) || allMuscles.length <= 2
      );

      // Build description
      const description = `${exerciseName} is a ${template.difficulty.toLowerCase()}-level ${primary.toLowerCase()} exercise${secondary.length ? ` that also engages the ${secondary.join(', ').toLowerCase()}` : ''}.`;

      // Build equipment list
      const equipment = variation.equipment.filter((e) => e !== 'None');

      // Build video URL (YouTube search)
      const videoQuery = exerciseName.toLowerCase().replace(/\s+/g, '+') + '+form';
      const videoUrl = `https://www.youtube.com/results?search_query=${videoQuery}`;

      // Variation-specific instruction prefix
      const instructionPrefix = variation.name === 'Bodyweight'
        ? 'Using only your bodyweight, '
        : variation.name === 'Resistance Band'
        ? 'With the resistance band secured, '
        : variation.name === 'Kettlebell'
        ? 'With the kettlebell, '
        : variation.name === 'Medicine Ball'
        ? 'Using the medicine ball, '
        : variation.name === 'Cable' || variation.equipment.includes('Cable Machine')
        ? 'At the cable station, '
        : '';

      const instructions = instructionPrefix
        ? [instructionPrefix + template.instructions[0].charAt(0).toLowerCase() + template.instructions[0].slice(1), ...template.instructions.slice(1)]
        : template.instructions;

      exercises.push({
        name: exerciseName,
        description,
        muscleGroups,
        equipment,
        instructions,
        videoUrl,
        difficulty: template.difficulty,
        isCustom: false,
      });
    }
  }

  return exercises;
}

// ──────────────────────────────────────────────
// PREMADE HABITS
// ──────────────────────────────────────────────

interface HabitTemplate {
  name: string;
  description: string;
  category: HabitCategory;
  frequency: string;
  targetValue: number;
  unit: string;
}

const habitTemplates: HabitTemplate[] = [
  // ── Water (2) ──
  {
    name: 'Drink 8 glasses of water daily',
    description: 'Stay hydrated by drinking at least 8 glasses (8 oz each) of water throughout the day.',
    category: 'WATER',
    frequency: 'daily',
    targetValue: 8,
    unit: 'glasses',
  },
  {
    name: 'Track water intake every meal',
    description: 'Log your water consumption at each meal to build a consistent hydration habit.',
    category: 'WATER',
    frequency: 'daily',
    targetValue: 3,
    unit: 'sessions',
  },

  // ── Steps (3) ──
  {
    name: 'Walk 10,000 steps daily',
    description: 'Hit 10,000 steps every day through walking, running, or daily activities.',
    category: 'STEPS',
    frequency: 'daily',
    targetValue: 10000,
    unit: 'steps',
  },
  {
    name: 'Take the stairs instead of elevator',
    description: 'Choose stairs over elevators and escalators whenever possible to increase daily activity.',
    category: 'STEPS',
    frequency: 'daily',
    targetValue: 1,
    unit: 'sessions',
  },
  {
    name: 'Morning walk (15 min)',
    description: 'Start your day with a 15-minute walk to boost energy and get your steps in early.',
    category: 'STEPS',
    frequency: 'daily',
    targetValue: 15,
    unit: 'minutes',
  },

  // ── Sleep (3) ──
  {
    name: 'Get 8 hours of sleep',
    description: 'Prioritize 8 hours of quality sleep each night for optimal recovery and performance.',
    category: 'SLEEP',
    frequency: 'daily',
    targetValue: 8,
    unit: 'hours',
  },
  {
    name: 'No screens 30 min before bed',
    description: 'Put away phones, tablets, and computers 30 minutes before bedtime to improve sleep quality.',
    category: 'SLEEP',
    frequency: 'daily',
    targetValue: 30,
    unit: 'minutes',
  },
  {
    name: 'Consistent bedtime routine',
    description: 'Go to bed and wake up at the same time each day to regulate your circadian rhythm.',
    category: 'SLEEP',
    frequency: 'daily',
    targetValue: 1,
    unit: 'sessions',
  },

  // ── Mindfulness (4) ──
  {
    name: '5-minute morning meditation',
    description: 'Spend 5 minutes in quiet meditation each morning to center yourself for the day ahead.',
    category: 'MINDFULNESS',
    frequency: 'daily',
    targetValue: 5,
    unit: 'minutes',
  },
  {
    name: 'Gratitude journal (3 things daily)',
    description: 'Write down 3 things you are grateful for each day to cultivate a positive mindset.',
    category: 'MINDFULNESS',
    frequency: 'daily',
    targetValue: 3,
    unit: 'items',
  },
  {
    name: 'Deep breathing breaks (3x daily)',
    description: 'Take 3 deep breathing breaks throughout the day to reduce stress and improve focus.',
    category: 'MINDFULNESS',
    frequency: 'daily',
    targetValue: 3,
    unit: 'sessions',
  },
  {
    name: 'Evening reflection (5 min)',
    description: 'Spend 5 minutes reflecting on your day — what went well, what you learned, and what you can improve.',
    category: 'MINDFULNESS',
    frequency: 'daily',
    targetValue: 5,
    unit: 'minutes',
  },

  // ── Nutrition (4) ──
  {
    name: 'Eat 5 servings of vegetables',
    description: 'Consume at least 5 servings of vegetables daily for essential vitamins, minerals, and fiber.',
    category: 'NUTRITION',
    frequency: 'daily',
    targetValue: 5,
    unit: 'servings',
  },
  {
    name: 'Hit daily protein target',
    description: 'Meet your daily protein intake goal to support muscle recovery and overall health.',
    category: 'NUTRITION',
    frequency: 'daily',
    targetValue: 1,
    unit: 'sessions',
  },
  {
    name: 'No processed foods',
    description: 'Avoid processed and ultra-processed foods. Choose whole, natural ingredients instead.',
    category: 'NUTRITION',
    frequency: 'daily',
    targetValue: 1,
    unit: 'sessions',
  },
  {
    name: 'Meal prep Sunday',
    description: 'Dedicate time each Sunday to prepare meals for the week ahead, saving time and making healthy eating easier.',
    category: 'NUTRITION',
    frequency: 'weekly',
    targetValue: 1,
    unit: 'sessions',
  },

  // ── Recovery (4) ──
  {
    name: 'Foam rolling (10 min)',
    description: 'Spend 10 minutes foam rolling to release muscle tension, improve mobility, and speed up recovery.',
    category: 'RECOVERY',
    frequency: 'daily',
    targetValue: 10,
    unit: 'minutes',
  },
  {
    name: 'Stretching routine (15 min)',
    description: 'Complete a 15-minute full-body stretching routine to maintain flexibility and prevent injury.',
    category: 'RECOVERY',
    frequency: 'daily',
    targetValue: 15,
    unit: 'minutes',
  },
  {
    name: 'Active recovery walk',
    description: 'Take a light walk on recovery days to promote blood flow and aid muscle repair.',
    category: 'RECOVERY',
    frequency: 'daily',
    targetValue: 20,
    unit: 'minutes',
  },
  {
    name: 'Ice bath or cold shower',
    description: 'Take an ice bath or cold shower to reduce inflammation, boost circulation, and enhance recovery.',
    category: 'RECOVERY',
    frequency: 'daily',
    targetValue: 1,
    unit: 'sessions',
  },

  // ── General (4) ──
  {
    name: 'Read for 20 minutes',
    description: 'Read for 20 minutes daily to expand knowledge, reduce stress, and improve mental clarity.',
    category: 'GENERAL',
    frequency: 'daily',
    targetValue: 20,
    unit: 'minutes',
  },
  {
    name: 'No alcohol today',
    description: 'Skip alcohol today to improve sleep quality, recovery, and overall health.',
    category: 'GENERAL',
    frequency: 'daily',
    targetValue: 1,
    unit: 'sessions',
  },
  {
    name: 'Take supplements/vitamins',
    description: 'Remember to take your daily supplements and vitamins for optimal health.',
    category: 'GENERAL',
    frequency: 'daily',
    targetValue: 1,
    unit: 'sessions',
  },
  {
    name: 'Posture check (hourly)',
    description: 'Check and correct your posture every hour while sitting or standing to prevent back and neck pain.',
    category: 'GENERAL',
    frequency: 'daily',
    targetValue: 8,
    unit: 'sessions',
  },
];

// ──────────────────────────────────────────────
// SYSTEM WORKOUT TEMPLATES (30 pre-built programs)
// ──────────────────────────────────────────────

interface TemplateExercise {
  name: string;
  sets: number;
  reps: string;
  restSeconds: number;
}

interface TemplateDay {
  dayOfWeek: number;
  workouts: string[];
}

interface TemplateSchedule {
  durationWeeks: number;
  days: TemplateDay[];
}

interface SystemTemplateDef {
  name: string;
  description: string;
  category: string;
  tags: string[];
  difficulty: Difficulty;
  exercises: TemplateExercise[];
  schedule: TemplateSchedule;
}

const systemTemplates: SystemTemplateDef[] = [
  // ═══ STRENGTH (6) ═══
  {
    name: 'Starting Strength',
    description: 'The classic beginner barbell program by Mark Rippetoe. Build a foundation of strength with three compound lifts per workout, three days per week. Linear progression means you add weight every session. Perfect for anyone new to barbell training or returning after a long layoff.',
    category: 'strength',
    tags: ['full_body', 'barbell', 'beginner', 'compound_lifts'],
    difficulty: 'BEGINNER',
    exercises: [
      { name: 'Barbell Squat', sets: 3, reps: '5', restSeconds: 120 },
      { name: 'Barbell Bench Press', sets: 3, reps: '5', restSeconds: 120 },
      { name: 'Conventional Deadlift', sets: 1, reps: '5', restSeconds: 180 },
      { name: 'Barbell Overhead Press', sets: 3, reps: '5', restSeconds: 120 },
      { name: 'Barbell Row', sets: 3, reps: '5', restSeconds: 90 },
      { name: 'Pull-Up', sets: 3, reps: '8', restSeconds: 90 },
    ],
    schedule: {
      durationWeeks: 12,
      days: [
        { dayOfWeek: 1, workouts: ['Workout A: Squat, Bench Press, Deadlift'] },
        { dayOfWeek: 3, workouts: ['Workout B: Squat, Overhead Press, Barbell Row'] },
        { dayOfWeek: 5, workouts: ['Workout A: Squat, Bench Press, Deadlift'] },
      ],
    },
  },
  {
    name: '5/3/1 Foundation',
    description: 'Jim Wendler\'s proven strength program for intermediate lifters. Four training days per week with a focus on one main lift each day plus assistance work. Uses percentage-based progression with built-in deload weeks. Ideal for those who have exhausted linear progression gains.',
    category: 'strength',
    tags: ['full_body', 'barbell', 'intermediate', 'powerlifting'],
    difficulty: 'INTERMEDIATE',
    exercises: [
      { name: 'Barbell Bench Press', sets: 3, reps: '5/3/1+', restSeconds: 180 },
      { name: 'Dumbbell Bench Press', sets: 5, reps: '10', restSeconds: 60 },
      { name: 'Dumbbell Row', sets: 5, reps: '10', restSeconds: 60 },
      { name: 'Face Pull', sets: 4, reps: '15', restSeconds: 45 },
      { name: 'Conventional Deadlift', sets: 3, reps: '5/3/1+', restSeconds: 180 },
      { name: 'Barbell Squat', sets: 5, reps: '10', restSeconds: 90 },
      { name: 'Hanging Knee Raise', sets: 5, reps: '12', restSeconds: 60 },
      { name: 'Barbell Overhead Press', sets: 3, reps: '5/3/1+', restSeconds: 180 },
      { name: 'Dumbbell Lateral Raise', sets: 5, reps: '15', restSeconds: 45 },
      { name: 'Barbell Row', sets: 5, reps: '10', restSeconds: 60 },
    ],
    schedule: {
      durationWeeks: 8,
      days: [
        { dayOfWeek: 1, workouts: ['Upper: Bench Press 5/3/1 + Assistance'] },
        { dayOfWeek: 2, workouts: ['Lower: Deadlift 5/3/1 + Assistance'] },
        { dayOfWeek: 4, workouts: ['Upper: Overhead Press 5/3/1 + Assistance'] },
        { dayOfWeek: 5, workouts: ['Lower: Squat 5/3/1 + Assistance'] },
      ],
    },
  },
  {
    name: 'Wendler\'s 5/3/1',
    description: 'The full Wendler 5/3/1 program with Boring But Big (BBB) assistance template. Advanced strength programming with periodized percentages across 4-week cycles. Each mesocycle builds to an AMRAP set that pushes your limits while managing fatigue intelligently.',
    category: 'strength',
    tags: ['full_body', 'barbell', 'advanced', 'powerlifting', 'periodized'],
    difficulty: 'ADVANCED',
    exercises: [
      { name: 'Barbell Bench Press', sets: 3, reps: '5/3/1+', restSeconds: 180 },
      { name: 'Dumbbell Bench Press', sets: 5, reps: '10', restSeconds: 60 },
      { name: 'Barbell Row', sets: 5, reps: '10', restSeconds: 60 },
      { name: 'Face Pull', sets: 4, reps: '15', restSeconds: 45 },
      { name: 'Barbell Squat', sets: 3, reps: '5/3/1+', restSeconds: 180 },
      { name: 'Conventional Deadlift', sets: 5, reps: '10', restSeconds: 90 },
      { name: 'Hanging Knee Raise', sets: 5, reps: '12', restSeconds: 60 },
      { name: 'Barbell Overhead Press', sets: 3, reps: '5/3/1+', restSeconds: 180 },
      { name: 'Dumbbell Lateral Raise', sets: 5, reps: '15', restSeconds: 45 },
      { name: 'Pull-Up', sets: 5, reps: '10', restSeconds: 60 },
    ],
    schedule: {
      durationWeeks: 12,
      days: [
        { dayOfWeek: 1, workouts: ['Upper: Bench 5/3/1 + BBB'] },
        { dayOfWeek: 2, workouts: ['Lower: Squat 5/3/1 + BBB'] },
        { dayOfWeek: 4, workouts: ['Upper: Press 5/3/1 + BBB'] },
        { dayOfWeek: 5, workouts: ['Lower: Deadlift 5/3/1 + BBB'] },
      ],
    },
  },
  {
    name: 'StrongLifts 5x5',
    description: 'The iconic beginner strength program built around five sets of five reps on the core barbell lifts. Simple, brutally effective, and proven by millions of lifters. Three non-consecutive training days per week with alternating A/B workouts. Add 2.5-5 lbs every session while the bar keeps moving.',
    category: 'strength',
    tags: ['full_body', 'barbell', 'beginner', 'compound_lifts', '5x5'],
    difficulty: 'BEGINNER',
    exercises: [
      { name: 'Barbell Squat', sets: 5, reps: '5', restSeconds: 120 },
      { name: 'Barbell Bench Press', sets: 5, reps: '5', restSeconds: 120 },
      { name: 'Barbell Row', sets: 5, reps: '5', restSeconds: 90 },
      { name: 'Barbell Overhead Press', sets: 5, reps: '5', restSeconds: 120 },
      { name: 'Conventional Deadlift', sets: 1, reps: '5', restSeconds: 180 },
      { name: 'Pull-Up', sets: 3, reps: '8', restSeconds: 90 },
      { name: 'Dumbbell Bicep Curl', sets: 3, reps: '10', restSeconds: 45 },
    ],
    schedule: {
      durationWeeks: 12,
      days: [
        { dayOfWeek: 1, workouts: ['Workout A: Squat, Bench, Row'] },
        { dayOfWeek: 3, workouts: ['Workout B: Squat, Press, Deadlift'] },
        { dayOfWeek: 5, workouts: ['Workout A: Squat, Bench, Row'] },
      ],
    },
  },
  {
    name: 'Powerlifting Prep',
    description: 'Competition-focused powerlifting program for advanced lifters preparing for a meet. Heavy emphasis on the competition lifts (Squat, Bench, Deadlift) with variations to address weak points. Includes overload work, competition practice singles, and accessory work tailored to each lift.',
    category: 'strength',
    tags: ['powerlifting', 'barbell', 'advanced', 'competition', 'SBD'],
    difficulty: 'ADVANCED',
    exercises: [
      { name: 'Barbell Squat', sets: 5, reps: '3-5', restSeconds: 180 },
      { name: 'Box Squat', sets: 4, reps: '5', restSeconds: 120 },
      { name: 'Leg Press', sets: 4, reps: '8', restSeconds: 90 },
      { name: 'Barbell Bench Press', sets: 5, reps: '3-5', restSeconds: 180 },
      { name: 'Close-Grip Barbell Bench Press', sets: 4, reps: '6', restSeconds: 120 },
      { name: 'Dumbbell Lateral Raise', sets: 4, reps: '12', restSeconds: 60 },
      { name: 'Conventional Deadlift', sets: 5, reps: '2-3', restSeconds: 180 },
      { name: 'Romanian Deadlift', sets: 4, reps: '6', restSeconds: 120 },
      { name: 'Barbell Row', sets: 4, reps: '8', restSeconds: 90 },
      { name: 'Hip Thrust', sets: 4, reps: '10', restSeconds: 90 },
    ],
    schedule: {
      durationWeeks: 12,
      days: [
        { dayOfWeek: 1, workouts: ['Squat Day: Competition Squat + Variations'] },
        { dayOfWeek: 2, workouts: ['Bench Day: Competition Bench + Variations'] },
        { dayOfWeek: 4, workouts: ['Deadlift Day: Competition Deadlift + Variations'] },
        { dayOfWeek: 5, workouts: ['Accessory: Weak Point Training'] },
      ],
    },
  },
  {
    name: 'Daily Dose Deadlift',
    description: 'A unique approach to building deadlift strength through daily submaximal practice. Lift moderate weights (70-80% of max) for low reps every day, reinforcing perfect technique while systematically building strength. Based on Bulgarian-style frequency training adapted for the deadlift.',
    category: 'strength',
    tags: ['deadlift', 'barbell', 'intermediate', 'daily_training', 'posterior_chain'],
    difficulty: 'INTERMEDIATE',
    exercises: [
      { name: 'Conventional Deadlift', sets: 3, reps: '1-3', restSeconds: 180 },
      { name: 'Pull-Up', sets: 4, reps: '8', restSeconds: 90 },
      { name: 'Face Pull', sets: 4, reps: '15', restSeconds: 45 },
      { name: 'Barbell Squat', sets: 3, reps: '5', restSeconds: 120 },
      { name: 'Hip Thrust', sets: 3, reps: '10', restSeconds: 90 },
      { name: 'Hollow Body Hold', sets: 3, reps: '30 sec', restSeconds: 45 },
    ],
    schedule: {
      durationWeeks: 8,
      days: [
        { dayOfWeek: 1, workouts: ['Deadlift: 3x1-3 @ 75%'] },
        { dayOfWeek: 2, workouts: ['Deadlift: 3x1-3 @ 75%'] },
        { dayOfWeek: 3, workouts: ['Deadlift: 3x1-3 @ 75%'] },
        { dayOfWeek: 4, workouts: ['Deadlift: 3x1-3 @ 75%'] },
        { dayOfWeek: 5, workouts: ['Deadlift: 3x1-3 @ 75%'] },
      ],
    },
  },

  // ═══ HYPERTROPHY (6) ═══
  {
    name: 'Push/Pull/Legs Split',
    description: 'The definitive hypertrophy split for intermediate lifters. Train six days per week, hitting each muscle group twice for maximum growth stimulus. Push days cover chest, shoulders, and triceps. Pull days target back and biceps. Leg days build quads, hamstrings, and calves. Higher volume drives muscle growth.',
    category: 'hypertrophy',
    tags: ['PPL', 'intermediate', 'muscle_building', '6x_week', 'bodybuilding'],
    difficulty: 'INTERMEDIATE',
    exercises: [
      { name: 'Barbell Bench Press', sets: 4, reps: '8-10', restSeconds: 90 },
      { name: 'Incline Dumbbell Bench Press', sets: 4, reps: '10-12', restSeconds: 60 },
      { name: 'Dumbbell Lateral Raise', sets: 4, reps: '15', restSeconds: 45 },
      { name: 'Tricep Pushdown', sets: 3, reps: '12-15', restSeconds: 45 },
      { name: 'Pull-Up', sets: 4, reps: '8-10', restSeconds: 90 },
      { name: 'Barbell Row', sets: 4, reps: '10-12', restSeconds: 60 },
      { name: 'Face Pull', sets: 4, reps: '15', restSeconds: 45 },
      { name: 'Barbell Bicep Curl', sets: 3, reps: '12-15', restSeconds: 45 },
      { name: 'Barbell Squat', sets: 4, reps: '8-10', restSeconds: 120 },
      { name: 'Leg Press', sets: 4, reps: '12-15', restSeconds: 90 },
    ],
    schedule: {
      durationWeeks: 8,
      days: [
        { dayOfWeek: 1, workouts: ['Push A: Chest, Shoulders, Triceps'] },
        { dayOfWeek: 2, workouts: ['Pull A: Back, Biceps, Rear Delts'] },
        { dayOfWeek: 3, workouts: ['Legs A: Quads, Hamstrings, Calves'] },
        { dayOfWeek: 4, workouts: ['Push B: Chest, Shoulders, Triceps'] },
        { dayOfWeek: 5, workouts: ['Pull B: Back, Biceps, Rear Delts'] },
        { dayOfWeek: 6, workouts: ['Legs B: Quads, Hamstrings, Calves'] },
      ],
    },
  },
  {
    name: 'Upper/Lower Split',
    description: 'Efficient four-day hypertrophy split alternating between upper and lower body training. Perfect for intermediate lifters who want solid muscle growth without training six days per week. Each muscle group gets hit twice weekly with moderate to high volume.',
    category: 'hypertrophy',
    tags: ['upper_lower', 'intermediate', 'muscle_building', '4x_week'],
    difficulty: 'INTERMEDIATE',
    exercises: [
      { name: 'Barbell Bench Press', sets: 4, reps: '8-10', restSeconds: 90 },
      { name: 'Barbell Row', sets: 4, reps: '10-12', restSeconds: 60 },
      { name: 'Dumbbell Overhead Press', sets: 3, reps: '10-12', restSeconds: 60 },
      { name: 'Pull-Up', sets: 3, reps: '10', restSeconds: 90 },
      { name: 'Dumbbell Lateral Raise', sets: 4, reps: '15', restSeconds: 45 },
      { name: 'Barbell Bicep Curl', sets: 3, reps: '12', restSeconds: 45 },
      { name: 'Barbell Squat', sets: 4, reps: '8-10', restSeconds: 120 },
      { name: 'Romanian Deadlift', sets: 4, reps: '10-12', restSeconds: 90 },
      { name: 'Leg Press', sets: 3, reps: '12-15', restSeconds: 90 },
      { name: 'Standing Calf Raise', sets: 4, reps: '15-20', restSeconds: 45 },
    ],
    schedule: {
      durationWeeks: 8,
      days: [
        { dayOfWeek: 1, workouts: ['Upper A: Chest, Back, Shoulders, Arms'] },
        { dayOfWeek: 2, workouts: ['Lower A: Quads, Hamstrings, Calves'] },
        { dayOfWeek: 4, workouts: ['Upper B: Chest, Back, Shoulders, Arms'] },
        { dayOfWeek: 5, workouts: ['Lower B: Quads, Hamstrings, Calves'] },
      ],
    },
  },
  {
    name: 'Bro Split',
    description: 'Classic bodybuilding split training each muscle group once per week with maximum volume. Each day is dedicated to one or two muscle groups, allowing for extreme focus and pump. Five training days per week with weekends off for recovery. Followed by generations of bodybuilders for packing on size.',
    category: 'hypertrophy',
    tags: ['bodybuilding', 'intermediate', 'bro_split', '5x_week', 'isolation'],
    difficulty: 'INTERMEDIATE',
    exercises: [
      { name: 'Barbell Bench Press', sets: 4, reps: '8-12', restSeconds: 90 },
      { name: 'Incline Dumbbell Bench Press', sets: 4, reps: '10-12', restSeconds: 60 },
      { name: 'Chest Fly', sets: 4, reps: '12-15', restSeconds: 45 },
      { name: 'Pull-Up', sets: 4, reps: '8-10', restSeconds: 90 },
      { name: 'Barbell Row', sets: 4, reps: '10-12', restSeconds: 60 },
      { name: 'Lat Pulldown', sets: 4, reps: '12-15', restSeconds: 45 },
      { name: 'Barbell Overhead Press', sets: 4, reps: '8-12', restSeconds: 90 },
      { name: 'Dumbbell Lateral Raise', sets: 4, reps: '15', restSeconds: 45 },
      { name: 'Barbell Bicep Curl', sets: 4, reps: '10-12', restSeconds: 45 },
      { name: 'Tricep Pushdown', sets: 4, reps: '12-15', restSeconds: 45 },
    ],
    schedule: {
      durationWeeks: 8,
      days: [
        { dayOfWeek: 1, workouts: ['Chest: Bench, Incline, Flyes'] },
        { dayOfWeek: 2, workouts: ['Back: Pull-Ups, Rows, Pulldowns'] },
        { dayOfWeek: 3, workouts: ['Shoulders: Press, Laterals, Rear Delts'] },
        { dayOfWeek: 4, workouts: ['Arms: Biceps + Triceps'] },
        { dayOfWeek: 5, workouts: ['Legs: Squat, Leg Press, Extensions'] },
      ],
    },
  },
  {
    name: 'Full Body Hypertrophy',
    description: 'Beginner-friendly full body hypertrophy program. Train three days per week with compound movements that build muscle everywhere simultaneously. Higher frequency means more total weekly volume per muscle group. Perfect for beginners who want to build muscle efficiently without complex splits.',
    category: 'hypertrophy',
    tags: ['full_body', 'beginner', 'muscle_building', '3x_week', 'compound_lifts'],
    difficulty: 'BEGINNER',
    exercises: [
      { name: 'Barbell Squat', sets: 3, reps: '10-12', restSeconds: 90 },
      { name: 'Barbell Bench Press', sets: 3, reps: '10-12', restSeconds: 90 },
      { name: 'Barbell Row', sets: 3, reps: '10-12', restSeconds: 60 },
      { name: 'Dumbbell Overhead Press', sets: 3, reps: '10-12', restSeconds: 60 },
      { name: 'Romanian Deadlift', sets: 3, reps: '10-12', restSeconds: 90 },
      { name: 'Lat Pulldown', sets: 3, reps: '10-12', restSeconds: 60 },
      { name: 'Dumbbell Bicep Curl', sets: 2, reps: '12-15', restSeconds: 45 },
      { name: 'Tricep Pushdown', sets: 2, reps: '12-15', restSeconds: 45 },
    ],
    schedule: {
      durationWeeks: 8,
      days: [
        { dayOfWeek: 1, workouts: ['Full Body A'] },
        { dayOfWeek: 3, workouts: ['Full Body B'] },
        { dayOfWeek: 5, workouts: ['Full Body A'] },
      ],
    },
  },
  {
    name: 'PHUL (Power Hypertrophy Upper Lower)',
    description: 'The best of both worlds: two power-focused days for strength and two hypertrophy-focused days for size. Upper and lower body each get one power day and one hypertrophy day. Perfect for intermediate lifters who want to get stronger AND bigger without choosing one over the other.',
    category: 'hypertrophy',
    tags: ['upper_lower', 'intermediate', 'power_building', '4x_week', 'hybrid'],
    difficulty: 'INTERMEDIATE',
    exercises: [
      { name: 'Barbell Bench Press', sets: 4, reps: '3-5', restSeconds: 180 },
      { name: 'Barbell Row', sets: 4, reps: '3-5', restSeconds: 120 },
      { name: 'Barbell Overhead Press', sets: 3, reps: '6-8', restSeconds: 120 },
      { name: 'Barbell Squat', sets: 4, reps: '3-5', restSeconds: 180 },
      { name: 'Conventional Deadlift', sets: 3, reps: '3-5', restSeconds: 180 },
      { name: 'Incline Dumbbell Bench Press', sets: 4, reps: '8-12', restSeconds: 60 },
      { name: 'Lat Pulldown', sets: 4, reps: '8-12', restSeconds: 60 },
      { name: 'Dumbbell Lateral Raise', sets: 4, reps: '12-15', restSeconds: 45 },
      { name: 'Leg Press', sets: 4, reps: '10-15', restSeconds: 90 },
      { name: 'Leg Curl', sets: 4, reps: '10-15', restSeconds: 60 },
    ],
    schedule: {
      durationWeeks: 8,
      days: [
        { dayOfWeek: 1, workouts: ['Upper Power: Heavy Compounds'] },
        { dayOfWeek: 2, workouts: ['Lower Power: Heavy Squat/Deadlift'] },
        { dayOfWeek: 4, workouts: ['Upper Hypertrophy: Volume Work'] },
        { dayOfWeek: 5, workouts: ['Lower Hypertrophy: Volume Work'] },
      ],
    },
  },
  {
    name: 'PHAT (Power Hypertrophy Adaptive Training)',
    description: 'Layne Norton\'s advanced hybrid program combining heavy power work with high-volume hypertrophy training. Five intense training days per week. Two power days using heavy compound lifts in lower rep ranges, three hypertrophy days with higher volume and isolation work. For advanced lifters ready to push their limits.',
    category: 'hypertrophy',
    tags: ['advanced', 'power_building', '5x_week', 'hybrid', 'high_volume'],
    difficulty: 'ADVANCED',
    exercises: [
      { name: 'Barbell Bench Press', sets: 3, reps: '3-5', restSeconds: 180 },
      { name: 'Barbell Row', sets: 3, reps: '3-5', restSeconds: 120 },
      { name: 'Barbell Overhead Press', sets: 3, reps: '5-8', restSeconds: 120 },
      { name: 'Barbell Squat', sets: 3, reps: '3-5', restSeconds: 180 },
      { name: 'Conventional Deadlift', sets: 3, reps: '3-5', restSeconds: 180 },
      { name: 'Dumbbell Bench Press', sets: 6, reps: '8-12', restSeconds: 60 },
      { name: 'Pull-Up', sets: 6, reps: '8-12', restSeconds: 90 },
      { name: 'Dumbbell Lateral Raise', sets: 4, reps: '12-15', restSeconds: 45 },
      { name: 'Hack Squat', sets: 6, reps: '8-12', restSeconds: 90 },
      { name: 'Leg Curl', sets: 4, reps: '12-15', restSeconds: 60 },
    ],
    schedule: {
      durationWeeks: 12,
      days: [
        { dayOfWeek: 1, workouts: ['Upper Power: Heavy Bench + Row'] },
        { dayOfWeek: 2, workouts: ['Lower Power: Heavy Squat + Deadlift'] },
        { dayOfWeek: 3, workouts: ['Back/Shoulders Hypertrophy'] },
        { dayOfWeek: 4, workouts: ['Lower Hypertrophy'] },
        { dayOfWeek: 5, workouts: ['Chest/Arms Hypertrophy'] },
      ],
    },
  },

  // ═══ WEIGHT LOSS (4) ═══
  {
    name: 'Metabolic Circuit',
    description: 'High-rep circuit training designed to maximize calorie burn and boost metabolism. Three full-body sessions per week that alternate between strength and cardio stations with minimal rest. Elevates heart rate throughout while preserving muscle mass. Perfect for beginners starting their fat loss journey.',
    category: 'weight_loss',
    tags: ['circuit', 'beginner', 'fat_loss', '3x_week', 'full_body', 'high_rep'],
    difficulty: 'BEGINNER',
    exercises: [
      { name: 'Bodyweight Squat', sets: 3, reps: '20', restSeconds: 30 },
      { name: 'Push-Up', sets: 3, reps: '15', restSeconds: 30 },
      { name: 'Dumbbell Row', sets: 3, reps: '15', restSeconds: 30 },
      { name: 'Jumping Jack', sets: 3, reps: '30 sec', restSeconds: 30 },
      { name: 'Lunge', sets: 3, reps: '12 each', restSeconds: 30 },
      { name: 'Dumbbell Overhead Press', sets: 3, reps: '15', restSeconds: 30 },
      { name: 'Plank', sets: 3, reps: '45 sec', restSeconds: 30 },
      { name: 'Mountain Climber', sets: 3, reps: '30 sec', restSeconds: 30 },
    ],
    schedule: {
      durationWeeks: 6,
      days: [
        { dayOfWeek: 1, workouts: ['Full Body Circuit A'] },
        { dayOfWeek: 3, workouts: ['Full Body Circuit B'] },
        { dayOfWeek: 5, workouts: ['Full Body Circuit A'] },
      ],
    },
  },
  {
    name: 'HIIT + Strength',
    description: 'Combines strength training with high-intensity interval training for maximum fat loss while building lean muscle. Four sessions per week: two strength-focused days and two HIIT/cardio days. The strength work preserves muscle mass while HIIT torches calories and improves cardiovascular conditioning.',
    category: 'weight_loss',
    tags: ['HIIT', 'intermediate', 'fat_loss', '4x_week', 'strength_cardio'],
    difficulty: 'INTERMEDIATE',
    exercises: [
      { name: 'Barbell Squat', sets: 4, reps: '10-12', restSeconds: 60 },
      { name: 'Barbell Bench Press', sets: 4, reps: '10-12', restSeconds: 60 },
      { name: 'Barbell Row', sets: 4, reps: '10-12', restSeconds: 60 },
      { name: 'Burpee', sets: 4, reps: '30 sec on/30 sec off', restSeconds: 30 },
      { name: 'Kettlebell Swing', sets: 4, reps: '20', restSeconds: 30 },
      { name: 'Battle Rope', sets: 4, reps: '30 sec', restSeconds: 30 },
      { name: 'Box Jump', sets: 4, reps: '10', restSeconds: 45 },
      { name: 'Jump Rope', sets: 4, reps: '45 sec', restSeconds: 30 },
    ],
    schedule: {
      durationWeeks: 8,
      days: [
        { dayOfWeek: 1, workouts: ['Strength: Full Body'] },
        { dayOfWeek: 2, workouts: ['HIIT: Intervals'] },
        { dayOfWeek: 4, workouts: ['Strength: Full Body'] },
        { dayOfWeek: 5, workouts: ['HIIT: Intervals'] },
      ],
    },
  },
  {
    name: 'Fat Burner 30',
    description: 'Time-efficient 30-minute workouts designed for busy people who want to lose weight. Three sessions per week that maximize calorie burn in minimal time. Each workout combines compound movements with short rest periods to keep heart rate elevated. No wasted time, just effective fat-burning training.',
    category: 'weight_loss',
    tags: ['30min', 'beginner', 'fat_loss', '3x_week', 'time_efficient', 'circuit'],
    difficulty: 'BEGINNER',
    exercises: [
      { name: 'Bodyweight Squat', sets: 3, reps: '15', restSeconds: 20 },
      { name: 'Push-Up', sets: 3, reps: '12', restSeconds: 20 },
      { name: 'Lunge', sets: 3, reps: '10 each', restSeconds: 20 },
      { name: 'Mountain Climber', sets: 3, reps: '25 sec', restSeconds: 20 },
      { name: 'Glute Bridge', sets: 3, reps: '15', restSeconds: 20 },
      { name: 'Plank', sets: 3, reps: '30 sec', restSeconds: 20 },
      { name: 'Jumping Jack', sets: 3, reps: '30 sec', restSeconds: 20 },
      { name: 'Burpee', sets: 3, reps: '8', restSeconds: 30 },
    ],
    schedule: {
      durationWeeks: 6,
      days: [
        { dayOfWeek: 1, workouts: ['30-Min Fat Burner'] },
        { dayOfWeek: 3, workouts: ['30-Min Fat Burner'] },
        { dayOfWeek: 5, workouts: ['30-Min Fat Burner'] },
      ],
    },
  },
  {
    name: 'Cardio + Core Crusher',
    description: 'Combines steady-state cardio with focused core training for comprehensive fat loss and midsection toning. Three sessions per week that alternate between cardio intervals and core strengthening circuits. While spot reduction is a myth, a strong core improves posture, performance, and the appearance of a leaner physique.',
    category: 'weight_loss',
    tags: ['cardio', 'core', 'beginner', 'fat_loss', '3x_week', 'ab_work'],
    difficulty: 'BEGINNER',
    exercises: [
      { name: 'Running', sets: 1, reps: '15 min', restSeconds: 0 },
      { name: 'Plank', sets: 3, reps: '45 sec', restSeconds: 30 },
      { name: 'Bicycle Crunch', sets: 3, reps: '20 each', restSeconds: 30 },
      { name: 'Hanging Knee Raise', sets: 3, reps: '12', restSeconds: 45 },
      { name: 'Russian Twist', sets: 3, reps: '20', restSeconds: 30 },
      { name: 'Hollow Body Hold', sets: 3, reps: '30 sec', restSeconds: 30 },
      { name: 'Jump Rope', sets: 3, reps: '60 sec', restSeconds: 30 },
      { name: 'Side Plank', sets: 3, reps: '30 sec each', restSeconds: 30 },
    ],
    schedule: {
      durationWeeks: 6,
      days: [
        { dayOfWeek: 1, workouts: ['Cardio + Core Circuit'] },
        { dayOfWeek: 3, workouts: ['Cardio + Core Circuit'] },
        { dayOfWeek: 5, workouts: ['Cardio + Core Circuit'] },
      ],
    },
  },

  // ═══ HOME / MINIMAL EQUIPMENT (5) ═══
  {
    name: 'Bodyweight Basics',
    description: 'No equipment, no gym, no excuses. A complete full-body program using only your bodyweight that builds functional strength, muscle endurance, and body control. Three sessions per week with progressive variations that keep challenging you as you get stronger. Perfect for home workouts, travel, or anyone starting their fitness journey.',
    category: 'bodyweight',
    tags: ['bodyweight', 'beginner', 'no_equipment', '3x_week', 'home', 'calisthenics'],
    difficulty: 'BEGINNER',
    exercises: [
      { name: 'Bodyweight Squat', sets: 3, reps: '20', restSeconds: 45 },
      { name: 'Push-Up', sets: 3, reps: '12-15', restSeconds: 45 },
      { name: 'Lunge', sets: 3, reps: '12 each', restSeconds: 45 },
      { name: 'Glute Bridge', sets: 3, reps: '15', restSeconds: 45 },
      { name: 'Plank', sets: 3, reps: '45 sec', restSeconds: 30 },
      { name: 'Side Plank', sets: 3, reps: '30 sec each', restSeconds: 30 },
      { name: 'Superman', sets: 3, reps: '12', restSeconds: 30 },
      { name: 'Bird Dog', sets: 3, reps: '10 each', restSeconds: 30 },
    ],
    schedule: {
      durationWeeks: 6,
      days: [
        { dayOfWeek: 1, workouts: ['Full Body Bodyweight'] },
        { dayOfWeek: 3, workouts: ['Full Body Bodyweight'] },
        { dayOfWeek: 5, workouts: ['Full Body Bodyweight'] },
      ],
    },
  },
  {
    name: 'Dumbbell Only Full Body',
    description: 'Complete full-body program using only dumbbells, making it perfect for home gyms with minimal equipment. Three weekly sessions covering every major muscle group with compound and isolation dumbbell movements. Progressive overload through weight increases, rep additions, and tempo changes.',
    category: 'bodyweight',
    tags: ['dumbbell', 'beginner', 'home', '3x_week', 'minimal_equipment', 'full_body'],
    difficulty: 'BEGINNER',
    exercises: [
      { name: 'Dumbbell Squat', sets: 3, reps: '12', restSeconds: 60 },
      { name: 'Dumbbell Bench Press', sets: 3, reps: '12', restSeconds: 60 },
      { name: 'Dumbbell Row', sets: 3, reps: '12 each', restSeconds: 60 },
      { name: 'Dumbbell Overhead Press', sets: 3, reps: '10-12', restSeconds: 60 },
      { name: 'Romanian Deadlift', sets: 3, reps: '12', restSeconds: 60 },
      { name: 'Dumbbell Bicep Curl', sets: 3, reps: '12-15', restSeconds: 45 },
      { name: 'Tricep Kickback', sets: 3, reps: '12-15', restSeconds: 45 },
      { name: 'Dumbbell Lateral Raise', sets: 3, reps: '15', restSeconds: 45 },
    ],
    schedule: {
      durationWeeks: 8,
      days: [
        { dayOfWeek: 1, workouts: ['Full Body Dumbbell A'] },
        { dayOfWeek: 3, workouts: ['Full Body Dumbbell B'] },
        { dayOfWeek: 5, workouts: ['Full Body Dumbbell A'] },
      ],
    },
  },
  {
    name: 'Resistance Band Program',
    description: 'Train anywhere with this complete resistance band program. Bands provide variable resistance that increases through the range of motion, creating unique muscle-building tension. Three sessions per week covering all major muscle groups. Perfect for travel, small spaces, or anyone who wants an affordable, portable training solution.',
    category: 'bodyweight',
    tags: ['resistance_band', 'beginner', 'home', '3x_week', 'travel', 'portable'],
    difficulty: 'BEGINNER',
    exercises: [
      { name: 'Banded Squat', sets: 3, reps: '15', restSeconds: 45 },
      { name: 'Banded Press', sets: 3, reps: '12-15', restSeconds: 45 },
      { name: 'Banded Row', sets: 3, reps: '15', restSeconds: 45 },
      { name: 'Banded Glute Bridge', sets: 3, reps: '15', restSeconds: 45 },
      { name: 'Banded Pull-Apart', sets: 3, reps: '15', restSeconds: 30 },
      { name: 'Banded Lateral Walk', sets: 3, reps: '12 each', restSeconds: 30 },
      { name: 'Banded Bicep Curl', sets: 3, reps: '15', restSeconds: 30 },
      { name: 'Banded Good Morning', sets: 3, reps: '15', restSeconds: 45 },
    ],
    schedule: {
      durationWeeks: 6,
      days: [
        { dayOfWeek: 1, workouts: ['Full Body Band Workout'] },
        { dayOfWeek: 3, workouts: ['Full Body Band Workout'] },
        { dayOfWeek: 5, workouts: ['Full Body Band Workout'] },
      ],
    },
  },
  {
    name: 'Kettlebell Fundamentals',
    description: 'Master the kettlebell with this comprehensive fundamentals program. Kettlebells combine strength, power, and cardiovascular conditioning in one tool. Three sessions per week covering swings, cleans, presses, squats, and carries. Builds full-body functional strength, explosive power, and work capacity simultaneously.',
    category: 'bodyweight',
    tags: ['kettlebell', 'intermediate', 'home', '3x_week', 'functional', 'full_body'],
    difficulty: 'INTERMEDIATE',
    exercises: [
      { name: 'Kettlebell Swing', sets: 4, reps: '15', restSeconds: 60 },
      { name: 'Kettlebell Goblet Squat', sets: 3, reps: '12', restSeconds: 60 },
      { name: 'Kettlebell Clean', sets: 3, reps: '8 each', restSeconds: 60 },
      { name: 'Kettlebell Overhead Press', sets: 3, reps: '10 each', restSeconds: 60 },
      { name: 'Kettlebell Row', sets: 3, reps: '12 each', restSeconds: 45 },
      { name: 'Kettlebell Turkish Get-Up', sets: 3, reps: '3 each', restSeconds: 90 },
      { name: 'Kettlebell Halo', sets: 3, reps: '8 each', restSeconds: 45 },
      { name: 'Kettlebell Front Rack Carry', sets: 3, reps: '30 sec', restSeconds: 45 },
    ],
    schedule: {
      durationWeeks: 8,
      days: [
        { dayOfWeek: 1, workouts: ['Kettlebell Strength + Power'] },
        { dayOfWeek: 3, workouts: ['Kettlebell Conditioning'] },
        { dayOfWeek: 5, workouts: ['Kettlebell Strength + Power'] },
      ],
    },
  },
  {
    name: 'Home Gym Hero',
    description: 'Maximize your home gym setup with this intermediate program using dumbbells and resistance bands together. Four sessions per week with an upper/lower split for balanced development. Band-resisted movements add accommodating resistance that dumbbells alone cannot provide.',
    category: 'bodyweight',
    tags: ['home', 'intermediate', 'dumbbell', 'resistance_band', '4x_week', 'upper_lower'],
    difficulty: 'INTERMEDIATE',
    exercises: [
      { name: 'Dumbbell Bench Press', sets: 4, reps: '10-12', restSeconds: 60 },
      { name: 'Dumbbell Row', sets: 4, reps: '10-12', restSeconds: 60 },
      { name: 'Dumbbell Overhead Press', sets: 3, reps: '10-12', restSeconds: 60 },
      { name: 'Banded Push-Up', sets: 3, reps: '15', restSeconds: 45 },
      { name: 'Dumbbell Bicep Curl', sets: 3, reps: '12-15', restSeconds: 45 },
      { name: 'Dumbbell Squat', sets: 4, reps: '12-15', restSeconds: 60 },
      { name: 'Romanian Deadlift', sets: 4, reps: '12', restSeconds: 60 },
      { name: 'Banded Glute Bridge', sets: 3, reps: '15', restSeconds: 45 },
      { name: 'Lunge', sets: 3, reps: '12 each', restSeconds: 45 },
      { name: 'Banded Lateral Walk', sets: 3, reps: '15 each', restSeconds: 30 },
    ],
    schedule: {
      durationWeeks: 8,
      days: [
        { dayOfWeek: 1, workouts: ['Upper Body: Dumbbells + Bands'] },
        { dayOfWeek: 2, workouts: ['Lower Body: Dumbbells + Bands'] },
        { dayOfWeek: 4, workouts: ['Upper Body: Dumbbells + Bands'] },
        { dayOfWeek: 5, workouts: ['Lower Body: Dumbbells + Bands'] },
      ],
    },
  },

  // ═══ SPORTS PERFORMANCE (3) ═══
  {
    name: 'Speed & Agility',
    description: 'Develop explosive speed, quick direction changes, and reactive agility for field and court sports. Three sessions per week combining plyometrics, acceleration drills, and lateral movement training. Includes strength work to build the foundation for speed.',
    category: 'sports_performance',
    tags: ['speed', 'agility', 'intermediate', 'plyometrics', '3x_week', 'athletic'],
    difficulty: 'INTERMEDIATE',
    exercises: [
      { name: 'Barbell Squat', sets: 4, reps: '5', restSeconds: 120 },
      { name: 'Box Jump', sets: 4, reps: '6', restSeconds: 90 },
      { name: 'Lunge', sets: 3, reps: '8 each', restSeconds: 60 },
      { name: 'Conventional Deadlift', sets: 4, reps: '5', restSeconds: 120 },
      { name: 'Sled Push', sets: 4, reps: '20 yd', restSeconds: 90 },
      { name: 'Burpee', sets: 3, reps: '10', restSeconds: 45 },
      { name: 'Mountain Climber', sets: 3, reps: '30 sec', restSeconds: 30 },
      { name: 'High Knees', sets: 3, reps: '20 sec', restSeconds: 30 },
    ],
    schedule: {
      durationWeeks: 8,
      days: [
        { dayOfWeek: 1, workouts: ['Speed & Power Development'] },
        { dayOfWeek: 3, workouts: ['Agility & Change of Direction'] },
        { dayOfWeek: 5, workouts: ['Speed & Reaction Training'] },
      ],
    },
  },
  {
    name: 'Vertical Jump Program',
    description: 'Science-based vertical jump training program. Four sessions per week combining maximal strength work, explosive plyometrics, and technique refinement. Progressive overload on both the strength and power components. Whether you want to dunk, spike, or just jump higher.',
    category: 'sports_performance',
    tags: ['vertical_jump', 'intermediate', 'plyometrics', '4x_week', 'power', 'basketball'],
    difficulty: 'INTERMEDIATE',
    exercises: [
      { name: 'Barbell Squat', sets: 5, reps: '3-5', restSeconds: 180 },
      { name: 'Conventional Deadlift', sets: 4, reps: '3-5', restSeconds: 180 },
      { name: 'Box Jump', sets: 5, reps: '5', restSeconds: 90 },
      { name: 'Lunge', sets: 4, reps: '6 each', restSeconds: 90 },
      { name: 'Hip Thrust', sets: 4, reps: '8', restSeconds: 90 },
      { name: 'Standing Calf Raise', sets: 4, reps: '15', restSeconds: 45 },
      { name: 'Barbell Row', sets: 4, reps: '6', restSeconds: 90 },
      { name: 'Plank', sets: 3, reps: '60 sec', restSeconds: 45 },
    ],
    schedule: {
      durationWeeks: 12,
      days: [
        { dayOfWeek: 1, workouts: ['Max Strength: Squat + Deadlift'] },
        { dayOfWeek: 2, workouts: ['Power: Plyometrics + Speed'] },
        { dayOfWeek: 4, workouts: ['Strength: Squat + Accessory'] },
        { dayOfWeek: 5, workouts: ['Power: Jumps + Reactive Work'] },
      ],
    },
  },
  {
    name: 'Endurance Athlete Strength',
    description: 'Strength training program specifically designed for runners, cyclists, triathletes, and other endurance athletes. Two focused sessions per week that build strength without compromising your primary sport training. Emphasizes single-leg stability, core strength, and injury prevention.',
    category: 'sports_performance',
    tags: ['endurance', 'beginner', 'strength', '2x_week', 'injury_prevention', 'single_leg'],
    difficulty: 'BEGINNER',
    exercises: [
      { name: 'Barbell Squat', sets: 3, reps: '8-10', restSeconds: 90 },
      { name: 'Romanian Deadlift', sets: 3, reps: '8-10', restSeconds: 90 },
      { name: 'Lunge', sets: 3, reps: '8 each', restSeconds: 60 },
      { name: 'Glute Bridge', sets: 3, reps: '12', restSeconds: 60 },
      { name: 'Pull-Up', sets: 3, reps: '8', restSeconds: 90 },
      { name: 'Push-Up', sets: 3, reps: '12-15', restSeconds: 45 },
      { name: 'Plank', sets: 3, reps: '60 sec', restSeconds: 45 },
      { name: 'Side Plank', sets: 3, reps: '30 sec each', restSeconds: 30 },
      { name: 'Standing Calf Raise', sets: 3, reps: '15', restSeconds: 45 },
      { name: 'Face Pull', sets: 3, reps: '15', restSeconds: 45 },
    ],
    schedule: {
      durationWeeks: 8,
      days: [
        { dayOfWeek: 2, workouts: ['Total Body Strength'] },
        { dayOfWeek: 5, workouts: ['Total Body Strength'] },
      ],
    },
  },

  // ═══ GENERAL FITNESS (4) ═══
  {
    name: 'Total Body Transformation',
    description: 'Complete beginner transformation program combining strength training, cardio, and mobility work. Three progressive phases take you from learning the fundamentals to confidently training on your own. Each full-body workout builds on the last with gradual increases in intensity and complexity.',
    category: 'general_fitness',
    tags: ['full_body', 'beginner', '3x_week', 'transformation', 'all_levels'],
    difficulty: 'BEGINNER',
    exercises: [
      { name: 'Bodyweight Squat', sets: 3, reps: '15', restSeconds: 60 },
      { name: 'Push-Up', sets: 3, reps: '10-15', restSeconds: 60 },
      { name: 'Dumbbell Row', sets: 3, reps: '12', restSeconds: 60 },
      { name: 'Glute Bridge', sets: 3, reps: '15', restSeconds: 45 },
      { name: 'Dumbbell Overhead Press', sets: 3, reps: '12', restSeconds: 60 },
      { name: 'Plank', sets: 3, reps: '30 sec', restSeconds: 30 },
      { name: 'Lunge', sets: 3, reps: '10 each', restSeconds: 60 },
      { name: 'Jumping Jack', sets: 3, reps: '45 sec', restSeconds: 30 },
    ],
    schedule: {
      durationWeeks: 12,
      days: [
        { dayOfWeek: 1, workouts: ['Full Body Foundation'] },
        { dayOfWeek: 3, workouts: ['Full Body Build'] },
        { dayOfWeek: 5, workouts: ['Full Body Challenge'] },
      ],
    },
  },
  {
    name: 'Fit Over 40',
    description: 'Training program specifically designed for adults over 40. Emphasizes joint-friendly movements, mobility work, and sustainable progression. Three sessions per week that build strength, maintain muscle mass, and support metabolic health without beating up your joints.',
    category: 'general_fitness',
    tags: ['over_40', 'beginner', '3x_week', 'joint_friendly', 'mobility', 'sustainable'],
    difficulty: 'BEGINNER',
    exercises: [
      { name: 'Bodyweight Squat', sets: 3, reps: '12-15', restSeconds: 60 },
      { name: 'Dumbbell Bench Press', sets: 3, reps: '10-12', restSeconds: 60 },
      { name: 'Lat Pulldown', sets: 3, reps: '10-12', restSeconds: 60 },
      { name: 'Glute Bridge', sets: 3, reps: '15', restSeconds: 45 },
      { name: 'Dumbbell Overhead Press', sets: 3, reps: '10-12', restSeconds: 60 },
      { name: 'Dumbbell Row', sets: 3, reps: '12', restSeconds: 60 },
      { name: 'Plank', sets: 3, reps: '30-45 sec', restSeconds: 30 },
      { name: 'Cat-Cow Stretch', sets: 2, reps: '10', restSeconds: 20 },
      { name: 'Hip Flexor Stretch', sets: 2, reps: '30 sec each', restSeconds: 20 },
    ],
    schedule: {
      durationWeeks: 8,
      days: [
        { dayOfWeek: 1, workouts: ['Full Body: Joint-Friendly'] },
        { dayOfWeek: 3, workouts: ['Full Body: Joint-Friendly'] },
        { dayOfWeek: 5, workouts: ['Full Body: Joint-Friendly'] },
      ],
    },
  },
  {
    name: 'Busy Professional',
    description: 'The ultimate time-efficient training program for professionals with packed schedules. Three focused 30-minute sessions per week that deliver maximum results in minimum time. Each workout uses compound movements, supersets, and minimal rest to maximize training density.',
    category: 'general_fitness',
    tags: ['30min', 'beginner', '3x_week', 'time_efficient', 'busy', 'supersets'],
    difficulty: 'BEGINNER',
    exercises: [
      { name: 'Dumbbell Squat', sets: 3, reps: '12', restSeconds: 30 },
      { name: 'Push-Up', sets: 3, reps: '12-15', restSeconds: 30 },
      { name: 'Dumbbell Row', sets: 3, reps: '12', restSeconds: 30 },
      { name: 'Dumbbell Overhead Press', sets: 3, reps: '12', restSeconds: 30 },
      { name: 'Plank', sets: 3, reps: '45 sec', restSeconds: 20 },
      { name: 'Lunge', sets: 3, reps: '10 each', restSeconds: 30 },
    ],
    schedule: {
      durationWeeks: 6,
      days: [
        { dayOfWeek: 1, workouts: ['30-Min Total Body Blitz'] },
        { dayOfWeek: 3, workouts: ['30-Min Total Body Blitz'] },
        { dayOfWeek: 5, workouts: ['30-Min Total Body Blitz'] },
      ],
    },
  },
  {
    name: 'New Mom Rebuild',
    description: 'Gentle, progressive program for postpartum women rebuilding strength and reconnecting with their core. Focuses on pelvic floor health, diastasis recti-safe core work, and functional full-body strength. Three sessions per week progressing from gentle activation to confident strength training.',
    category: 'general_fitness',
    tags: ['postpartum', 'beginner', '3x_week', 'core', 'pelvic_floor', 'womens_health'],
    difficulty: 'BEGINNER',
    exercises: [
      { name: 'Glute Bridge', sets: 3, reps: '12', restSeconds: 45 },
      { name: 'Bird Dog', sets: 3, reps: '8 each', restSeconds: 45 },
      { name: 'Bodyweight Squat', sets: 3, reps: '12', restSeconds: 45 },
      { name: 'Side Plank', sets: 3, reps: '15 sec each', restSeconds: 30 },
      { name: 'Dumbbell Row', sets: 3, reps: '12', restSeconds: 45 },
      { name: 'Push-Up', sets: 3, reps: '8-12', restSeconds: 45 },
      { name: 'Cat-Cow Stretch', sets: 3, reps: '8', restSeconds: 20 },
      { name: 'Child Pose', sets: 2, reps: '30 sec', restSeconds: 20 },
      { name: 'Lunge', sets: 3, reps: '8 each', restSeconds: 45 },
    ],
    schedule: {
      durationWeeks: 12,
      days: [
        { dayOfWeek: 1, workouts: ['Core & Pelvic Floor Activation'] },
        { dayOfWeek: 3, workouts: ['Full Body Strength Rebuild'] },
        { dayOfWeek: 5, workouts: ['Core & Full Body Integration'] },
      ],
    },
  },

  // ═══ REHAB / PREHAB (2) ═══
  {
    name: 'Knee Rehab & Strengthen',
    description: 'Rehabilitation-focused program for knee pain, post-injury recovery, or chronic knee issues. Builds strength in the quadriceps, hamstrings, glutes, and calves — the muscles that support and stabilize the knee joint. Progressive loading with emphasis on proper form and controlled tempo.',
    category: 'rehab',
    tags: ['knee', 'beginner', '3x_week', 'rehab', 'prehab', 'joint_health'],
    difficulty: 'BEGINNER',
    exercises: [
      { name: 'Bodyweight Squat', sets: 3, reps: '15', restSeconds: 60 },
      { name: 'Glute Bridge', sets: 3, reps: '15', restSeconds: 45 },
      { name: 'Leg Curl', sets: 3, reps: '12-15', restSeconds: 45 },
      { name: 'Step-Up', sets: 3, reps: '10 each', restSeconds: 60 },
      { name: 'Hip Abduction', sets: 3, reps: '15', restSeconds: 45 },
      { name: 'Standing Calf Raise', sets: 3, reps: '15', restSeconds: 45 },
      { name: 'Clamshell', sets: 3, reps: '15 each', restSeconds: 30 },
      { name: 'Quad Stretch', sets: 2, reps: '30 sec each', restSeconds: 20 },
      { name: 'Hamstring Stretch', sets: 2, reps: '30 sec each', restSeconds: 20 },
    ],
    schedule: {
      durationWeeks: 8,
      days: [
        { dayOfWeek: 1, workouts: ['Knee Strengthening A'] },
        { dayOfWeek: 3, workouts: ['Knee Strengthening B'] },
        { dayOfWeek: 5, workouts: ['Knee Strengthening A'] },
      ],
    },
  },
  {
    name: 'Back Health & Core Stability',
    description: 'Comprehensive back health program combining core stability training, spinal mobility work, and posterior chain strengthening. Designed for desk workers, those with a history of back pain, and anyone wanting to build a resilient spine. Three sessions per week focusing on anti-rotation, anti-extension, and proper hip hinge mechanics.',
    category: 'rehab',
    tags: ['back', 'beginner', '3x_week', 'rehab', 'core', 'posture', 'prehab'],
    difficulty: 'BEGINNER',
    exercises: [
      { name: 'Bird Dog', sets: 3, reps: '10 each', restSeconds: 45 },
      { name: 'Plank', sets: 3, reps: '45 sec', restSeconds: 30 },
      { name: 'Side Plank', sets: 3, reps: '30 sec each', restSeconds: 30 },
      { name: 'Glute Bridge', sets: 3, reps: '15', restSeconds: 45 },
      { name: 'Cat-Cow Stretch', sets: 3, reps: '10', restSeconds: 30 },
      { name: 'Superman', sets: 3, reps: '10', restSeconds: 45 },
      { name: 'Face Pull', sets: 3, reps: '15', restSeconds: 45 },
      { name: 'Pallof Press', sets: 3, reps: '10 each', restSeconds: 45 },
      { name: 'Child Pose', sets: 2, reps: '45 sec', restSeconds: 20 },
      { name: 'Thoracic Extension', sets: 3, reps: '10', restSeconds: 30 },
    ],
    schedule: {
      durationWeeks: 8,
      days: [
        { dayOfWeek: 1, workouts: ['Core Stability + Mobility'] },
        { dayOfWeek: 3, workouts: ['Posterior Chain + Anti-Rotation'] },
        { dayOfWeek: 5, workouts: ['Core Stability + Mobility'] },
      ],
    },
  },
];

async function seedSystemTemplates(systemUserId: string) {
  console.log('\n🌱 Seeding system workout templates...');
  console.log(`Generated ${systemTemplates.length} system templates`);

  // Idempotent: delete all system templates first
  const deleted = await prisma.workoutPlan.deleteMany({
    where: { isSystemTemplate: true },
  });
  console.log(`Cleared ${deleted.count} existing system templates`);

  // Insert templates
  let inserted = 0;
  for (const template of systemTemplates) {
    await prisma.workoutPlan.create({
      data: {
        userId: systemUserId,
        name: template.name,
        description: template.description,
        exercises: template.exercises as any,
        schedule: template.schedule as any,
        isTemplate: true,
        isSystemTemplate: true,
        category: template.category,
        tags: template.tags,
        difficulty: template.difficulty,
        status: 'PUBLISHED',
      },
    });
    inserted++;
  }

  console.log(`✅ Seeded ${inserted} system workout templates successfully!`);
}

// ──────────────────────────────────────────────
// SEED EXECUTION
// ──────────────────────────────────────────────

async function main() {
  console.log('🌱 Seeding exercise library...');

  const exercises = generateExercises();
  console.log(`Generated ${exercises.length} exercises from ${templates.length} templates`);

  // Idempotent: delete all non-custom exercises first
  const deleted = await prisma.exercise.deleteMany({
    where: { isCustom: false },
  });
  console.log(`Cleared ${deleted.count} existing exercises`);

  // Insert in batches of 100 within a transaction
  const BATCH_SIZE = 100;
  let inserted = 0;

  for (let i = 0; i < exercises.length; i += BATCH_SIZE) {
    const batch = exercises.slice(i, i + BATCH_SIZE);
    await prisma.$transaction(
      batch.map((ex) =>
        prisma.exercise.create({ data: ex })
      )
    );
    inserted += batch.length;
    console.log(`  Inserted ${inserted}/${exercises.length} exercises`);
  }

  console.log(`✅ Seeded ${inserted} exercises successfully!`);

  // ── Seed Pre-Made Habits ──
  console.log('\n🌱 Seeding pre-made habits...');
  console.log(`Generated ${habitTemplates.length} habit templates`);

  // Idempotent: delete all non-custom habits first
  const deletedHabits = await prisma.habit.deleteMany({
    where: { isCustom: false },
  });
  console.log(`Cleared ${deletedHabits.count} existing habits`);

  // Insert habits in a transaction
  let habitsInserted = 0;
  for (const habit of habitTemplates) {
    await prisma.habit.create({
      data: {
        name: habit.name,
        description: habit.description,
        category: habit.category,
        frequency: habit.frequency,
        targetValue: habit.targetValue,
        unit: habit.unit,
        isCustom: false,
      },
    });
    habitsInserted++;
  }

  console.log(`✅ Seeded ${habitsInserted} pre-made habits successfully!`);

  // ── Seed Default Assessment Templates ──
  console.log('\n🌱 Seeding default assessment templates...');

  const defaultTemplates = [
    // ── PAR-Q ──
    {
      name: 'PAR-Q (Physical Activity Readiness Questionnaire)',
      description: 'Standard pre-exercise screening questionnaire to identify individuals who may need medical clearance before starting an exercise program.',
      isDefault: true,
      fields: [
        { id: 'full_name', type: 'text', label: 'Full Name', required: true, placeholder: 'Enter your full name', order: 1 },
        { id: 'dob', type: 'date', label: 'Date of Birth', required: true, order: 2 },
        { id: 'heart_condition', type: 'yes_no', label: 'Has your doctor ever said you have a heart condition and that you should only do physical activity recommended by a doctor?', required: true, order: 3 },
        { id: 'chest_pain', type: 'yes_no', label: 'Do you feel pain in your chest when you do physical activity?', required: true, order: 4 },
        { id: 'chest_pain_rest', type: 'yes_no', label: 'In the past month, have you had chest pain when you were not doing physical activity?', required: true, order: 5 },
        { id: 'dizziness', type: 'yes_no', label: 'Do you lose your balance because of dizziness or have you ever lost consciousness?', required: true, order: 6 },
        { id: 'bone_joint', type: 'yes_no', label: 'Do you have a bone or joint problem that could be made worse by a change in your physical activity?', required: true, order: 7 },
        { id: 'blood_pressure', type: 'yes_no', label: 'Is your doctor currently prescribing drugs for your blood pressure or heart condition?', required: true, order: 8 },
        { id: 'other_reasons', type: 'textarea', label: 'Do you know of any other reason why you should not do physical activity?', required: false, placeholder: 'Please describe any other conditions or concerns...', order: 9 },
        { id: 'signature', type: 'text', label: 'Signature: I understand that the information I have provided is correct and complete to the best of my knowledge. I will inform my coach of any changes to my health status.', required: true, placeholder: 'Type your full name to sign', order: 10 },
      ],
    },
    // ── Health History ──
    {
      name: 'Health History',
      description: 'Comprehensive health history questionnaire to help your coach understand your medical background and design a safe, effective program.',
      isDefault: true,
      fields: [
        { id: 'medical_conditions', type: 'textarea', label: 'Current or past medical conditions', required: false, placeholder: 'e.g., diabetes, hypertension, thyroid issues, asthma...', order: 1 },
        { id: 'medications', type: 'textarea', label: 'Current medications and supplements', required: false, placeholder: 'List any prescription medications, over-the-counter drugs, and supplements you take regularly...', order: 2 },
        { id: 'surgeries', type: 'textarea', label: 'Previous surgeries', required: false, placeholder: 'List any surgeries and approximate dates...', order: 3 },
        { id: 'allergies', type: 'textarea', label: 'Allergies', required: false, placeholder: 'Food, medication, environmental allergies...', order: 4 },
        { id: 'family_heart', type: 'yes_no', label: 'Family history of heart disease?', required: true, order: 5 },
        { id: 'pregnancy', type: 'yes_no', label: 'Pregnant or planning pregnancy?', required: false, order: 6 },
        { id: 'injuries', type: 'textarea', label: 'Current or past injuries', required: false, placeholder: 'Describe any injuries that still affect you...', order: 7 },
        { id: 'physical_therapy', type: 'textarea', label: 'Physical therapy or chiropractic care', required: false, placeholder: 'Current or past physical therapy, chiropractic, or other rehabilitative care...', order: 8 },
      ],
    },
    // ── Fitness Assessment ──
    {
      name: 'Fitness Assessment',
      description: 'Help your coach understand your current fitness level, lifestyle habits, and exercise preferences.',
      isDefault: true,
      fields: [
        { id: 'exercise_routine', type: 'multiple_choice', label: 'Current exercise routine', required: true, options: ['None / Sedentary', 'Light walking occasionally', 'Moderate 2-3x per week', 'Active 4-5x per week', 'Very active daily'], order: 1 },
        { id: 'sleep_hours', type: 'number', label: 'Hours of sleep per night', required: true, min: 0, max: 12, placeholder: 'Average hours per night', order: 2 },
        { id: 'stress_level', type: 'scale', label: 'Stress level (1-10)', required: true, min: 1, max: 10, order: 3 },
        { id: 'energy_level', type: 'multiple_choice', label: 'Energy level throughout the day', required: true, options: ['Low / Always tired', 'Moderate / Some dips', 'High / Consistent'], order: 4 },
        { id: 'sitting_hours', type: 'number', label: 'Hours sitting per day', required: true, min: 0, max: 16, placeholder: 'Work + commute + leisure sitting', order: 5 },
        { id: 'previous_experience', type: 'textarea', label: 'Previous workout experience', required: false, placeholder: 'What types of exercise have you done before? What did you enjoy?', order: 6 },
        { id: 'enjoy_exercise', type: 'textarea', label: 'What do you enjoy most about exercise?', required: false, placeholder: 'e.g., the energy boost, the challenge, the social aspect...', order: 7 },
        { id: 'dislike_exercise', type: 'textarea', label: 'What do you dislike about exercise?', required: false, placeholder: 'e.g., boredom, soreness, crowded gyms, lack of time...', order: 8 },
      ],
    },
    // ── Goal Setting Intake ──
    {
      name: 'Goal Setting Intake',
      description: 'Define your fitness goals, identify obstacles, and help your coach build a plan that fits your life.',
      isDefault: true,
      fields: [
        { id: 'primary_goal', type: 'multiple_choice', label: 'Primary fitness goal', required: true, options: ['Lose weight', 'Build muscle', 'Increase strength', 'Improve endurance', 'Tone / Definition', 'Rehab / Recovery', 'General health', 'Sports performance'], order: 1 },
        { id: 'specific_goal', type: 'textarea', label: 'Specific goal', required: false, placeholder: 'e.g., "Lose 10kg in 3 months", "Run a 5K in under 25 minutes", "Deadlift 2x bodyweight"...', order: 2 },
        { id: 'why_important', type: 'textarea', label: 'Why is this goal important to you?', required: true, placeholder: 'Understanding your "why" helps your coach keep you motivated...', order: 3 },
        { id: 'tried_before', type: 'textarea', label: 'What have you tried before?', required: false, placeholder: 'What worked? What did not work? What made you stop?', order: 4 },
        { id: 'obstacles', type: 'checkboxes', label: 'What obstacles do you face?', required: false, options: ['Time', 'Motivation', 'Knowledge', 'Injuries', 'Finances', 'Family commitments', 'Work schedule'], order: 5 },
        { id: 'days_per_week', type: 'number', label: 'How many days per week can you commit?', required: true, min: 1, max: 7, order: 6 },
        { id: 'workout_time', type: 'multiple_choice', label: 'Preferred workout time', required: true, options: ['Early morning', 'Late morning', 'Afternoon', 'Evening', 'Varies'], order: 7 },
        { id: 'equipment', type: 'checkboxes', label: 'Available equipment', required: false, options: ['Full gym', 'Dumbbells only', 'Barbell + rack', 'Resistance bands', 'Kettlebell', 'Bodyweight only', 'Cardio machines', 'None'], order: 8 },
        { id: 'nutrition', type: 'checkboxes', label: 'Nutrition preferences', required: false, options: ['No restrictions', 'Vegetarian', 'Vegan', 'Pescatarian', 'Keto', 'Low carb', 'Gluten-free', 'Dairy-free', 'Halal', 'Kosher'], order: 9 },
      ],
    },
  ];

  // Idempotent: delete default templates first
  await prisma.assessmentTemplate.deleteMany({
    where: { isDefault: true },
  });

  // Also delete responses for deleted templates (Cascade handles this, but just to be safe)
  let templatesInserted = 0;
  for (const template of defaultTemplates) {
    await prisma.assessmentTemplate.create({
      data: {
        name: template.name,
        description: template.description,
        fields: template.fields as any,
        isDefault: true,
        coachId: null,
      },
    });
    templatesInserted++;
  }

  console.log(`✅ Seeded ${templatesInserted} default assessment templates successfully!`);

  // ── Seed System Workout Templates ──
  // Upsert a system user to own the templates (required FK)
  const systemUser = await prisma.user.upsert({
    where: { email: 'system@pensacola.fit' },
    update: {},
    create: {
      email: 'system@pensacola.fit',
      firebaseUid: 'system-template-owner',
      role: 'ADMIN',
      profile: { name: 'System' },
    },
  });
  await seedSystemTemplates(systemUser.id);
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
