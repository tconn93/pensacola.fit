# **Pensacola**.**Fit** 
### **Fitness Coach App**

## Core Functionality  
#### Target audience is everyone.  
#### The app will be an AI powered fitness coach that wiil:  
1.  create personalized workout plans based off of the user's goals
      - provide motivation notifications 
      - track physical progress with pictures and logging workout  
2. Create a personalized meal plan, grocery list  
    - notify users with reminders of when to thaw, prep, and cook meals. 

## Platform and Technology  
For the mobile app:
  - React Native w/ Expo
  - Notifications w/ Firebase messages  

For the Web UI: 
  - React & Vite

For the API:
  - Express.js

## Functional Requirements  
1. **User Onboarding and Profiles (Must-have)**: Users can create accounts, set up profiles with basic info (age, weight, height, fitness goals like "lose weight" or "build muscle", and current level).

2. **Workout Library and Personalized Plans (Must-have)**: Pre-built workout routines (e.g., 30-day strength program) selectable based on user goals. Basic personalization (e.g., adjust intensity via beginner/intermediate/advanced tiers).

3.  **Workout Execution and Tracking (Must-have)**: In-app guided workouts with timers, video demos, and progress logging (e.g., sets/reps completed, calories burned estimate).

4.  **Progress Dashboard (Should-have)**: Visual charts showing workout history, weight trends, and goal progress (e.g., streaks, achievements).

5. **Coaching Features (Should-have)**: Basic virtual coach via push notifications/reminders (e.g., "Time for your workout!") and simple tips (e.g., hydration reminders).

6. **Nutrition Integration (Could-have)**: Basic food logging tied to workouts (e.g., calorie intake tracker).

7. **Social/Community**: Sharing, leaderboards, or forums 

### Non-Functional Requirements
- Performance: App should load workouts in <2 seconds; support offline mode for plans.  
- Usability: Intuitive UI/UX with accessibility (e.g., screen reader support); onboarding in <5 minutes.  
- Security: Secure user data storage (encrypted); comply with data privacy laws.  
- Scalability: Backend should handle 10K users with minimal downtime.  
- Compatibility: iOS 14+, Android 10+; responsive on phones/tablets.  

## User Stories (Sample)
1. As a new user, I want to create a profile so I can get personalized workouts.  
2. As a user, I want to select and follow a workout plan so I can exercise effectively.  
3. As a user, I want to log my workout progress so I can track my improvements. 
4. ...etc