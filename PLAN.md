You are an expert full-stack mobile app architect and AI integration specialist. Build a complete, production-ready specification (and starter codebase structure) for a cross-platform fitness app called **GymCoach AI**.

The app must replicate **every feature** of the popular Trainerize fitness coaching platform, plus the following enhancements requested by the owner:

1. **Two user roles with separate dashboards**
   - Coaches (and gym admins) – manage many clients, teams, and locations.
   - Clients – simple, motivating mobile experience.

2. **Full Trainerize feature parity (must include all of these)**
   - Workout programs: AI Workout Builder (conversational – coach describes goals and the AI creates a full structured plan they can edit), custom programs, phased training, exercise library with 1,000+ exercises (videos, instructions, muscle groups), on-demand workouts, Workout of the Day (WOD), live or recorded video classes.
   - Clients log workouts: sets, reps, weight, RPE, notes, form-check video upload. Real-time progress graphs and compliance %.
   - Nutrition: full in-app meal tracking (photo upload, barcode scan, food search with USDA data, macro & calorie breakdowns). Coaches assign meal plans or recipes. Clients see daily nutrition goals and compliance scores.
   - Habits & lifestyle coaching: pre-made + custom habits (water, steps, sleep, mindfulness). Streaks, badges, milestones, reactions (“high-five” emojis).
   - Engagement: 1:1 and group in-app messaging (text, voice notes, video calls), community groups, challenges (leaderboards or threshold), automated motivational messages.
   - Progress tracking: body measurements, progress photos, weight, graphs, weekly reports, check-ins.
   - Calendar & scheduling: workouts, appointments, classes; clients can self-book.
   - Business tools: integrated payments (Stripe or similar) for packages, memberships, sessions, digital products. Client management with tags, compliance overview, team roles for gyms with multiple coaches/locations.
   - Integrations: Apple Health / Apple Watch, Google Fit, Garmin, Fitbit, Withings, MyFitnessPal, Zapier, calendar sync, YouTube video import.

3. **Strong AI features for coaches (your #1 request)**
   - Coaches have an AI chat inside the coach dashboard. Example prompt the coach can type: “Create a 12-week hypertrophy program for a 35-year-old busy dad with bad knees who can only train 4 days per week at home.” The AI instantly generates a full program the coach can tweak and assign.
   - Same AI also builds complete meal plans based on client goals, allergies, schedule, budget, and food preferences.
   - Coaches review/approve everything before it goes to the client.

4. **Client-friendly daily-life features (your extra requests)**
   - **Grocery Shopping List**: From the assigned meal plan, the app auto-generates a categorized, weekly shopping list (produce, proteins, pantry). It includes healthy swaps and quantities. Client can mark items as bought and export to their phone’s notes or shopping app.
   - **Morning Prep Guide for Dinner**: For every evening dinner recipe in the plan, the app shows a simple morning checklist like: “Take 2 chicken breasts out of the freezer now. Chop bell peppers and onion and store in a container in the fridge. Marinate chicken in the bag you’ll find in the door shelf.” This makes healthy cooking realistic after work/gym. The guide appears in the client’s daily “Things To Do” list and can be marked complete.

5. **Custom branding / white-label experience (exactly like Trainerize)**
   - Gyms and coaches must be able to make the entire app feel 100% custom-built for them.
   - Options: custom app name, logo, splash screen, color theme, navigation icons, welcome video on first login, custom badges/animations.
   - Two levels: “Pro” (independent coaches) and “Studio/Gym” (full custom iOS + Android app store listings, own icon in stores).
   - When a client opens the app it should look and feel like “ABC Fitness Coach App” or “Pensacola Strong Gym Coach” — not GymCoach AI.

6. **Technical requirements**
   - Cross-platform mobile apps (iOS & Android) using Flutter or React Native.
   - Web dashboard for coaches (React or similar).
   - Backend: Firebase or Supabase (auth, database, storage, push notifications).
   - AI: use Grok API, OpenAI, or Claude API with well-engineered prompts for workout/meal-plan generation. Include example prompt templates in the spec.
   - Offline support for workout logging and habit tracking.
   - Secure user authentication, push notifications for reminders and motivational messages.
   - Scalable for thousands of clients.

**Deliverables I want from you:**
1. Full feature specification with user stories and flows (e.g., “Coach logs in → sees client list → taps AI Builder → types request → AI returns editable workout”).
2. Database schema (clients, programs, meals, logs, etc.).
3. UI/UX descriptions or simple component list for key screens.
4. Sample code structure (folder layout) and key code snippets (especially AI integration and grocery/prep logic).
5. Step-by-step implementation plan, including how to handle white-label branding.
6. Security, performance, and best-practice notes.

Make everything easy for non-tech users to understand and love. Focus on motivation, simplicity, and real-life helpfulness (especially the grocery list and morning prep guide). The goal is an app that lets coaches scale their business while clients feel supported every single day—even on busy weeknights after the gym.

Start building the full specification now.