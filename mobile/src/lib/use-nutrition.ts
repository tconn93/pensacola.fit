import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "./auth-context";
import { apiFetch } from "./api-client";

// ── Types ──

export interface MealIngredient {
  name: string;
  quantity: string;
  unit: string;
}

export interface Macros {
  protein: number;
  carbs: number;
  fat: number;
}

export interface Meal {
  name: string;
  ingredients: MealIngredient[];
  calories: number;
  macros: Macros;
  instructions?: string;
}

export interface MealPlanSchedule {
  durationDays: number;
  dailyMeals: { day: number; meals: Meal[] }[];
}

export interface MealPlan {
  id: string;
  userId: string;
  name: string;
  meals: Meal[];
  groceryList: Record<string, MealIngredient[]>;
  schedule: MealPlanSchedule;
  coachId: string | null;
  isTemplate: boolean;
  generatedAt: string;
  updatedAt: string;
}

export interface FoodEntry {
  id: string;
  userId: string;
  date: string;
  mealType: "breakfast" | "lunch" | "dinner" | "snack" | null;
  photoUrl: string | null;
  barcode: string | null;
  foodName: string;
  brandName: string | null;
  servingQty: number | null;
  servingUnit: string | null;
  calories: number | null;
  macros: Macros | null;
  notes: string | null;
}

export interface DailyNutritionLog {
  id: string;
  userId: string;
  date: string;
  targetCalories: number | null;
  targetMacros: Macros | null;
  totalCalories: number | null;
  totalMacros: Macros | null;
  waterMl: number | null;
  notes: string | null;
}

// ── Hooks ──

export function useMealPlans() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["nutrition", "plans"],
    queryFn: () => apiFetch<{ plans: MealPlan[] }>("/api/nutrition/plans", token),
    enabled: !!token,
  });
}

export function useMealPlan(id: string) {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["nutrition", "plan", id],
    queryFn: () => apiFetch<{ plan: MealPlan }>(`/api/nutrition/plans/${id}`, token),
    enabled: !!token && !!id,
  });
}

export function useTodayMeals() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["nutrition", "today"],
    queryFn: () =>
      apiFetch<{ meals: Meal[]; plan: MealPlan | null }>("/api/nutrition/today", token),
    enabled: !!token,
  });
}

export function useDailyNutritionLog(date: string) {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["nutrition", "log", date],
    queryFn: () =>
      apiFetch<{ log: DailyNutritionLog }>(`/api/nutrition/log?date=${date}`, token),
    enabled: !!token && !!date,
  });
}

export function useFoodEntries(date: string) {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["nutrition", "entries", date],
    queryFn: () =>
      apiFetch<{ entries: FoodEntry[] }>(`/api/nutrition/entries?date=${date}`, token),
    enabled: !!token && !!date,
  });
}

export function useLogFood() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (entry: {
      foodName: string;
      mealType?: string;
      calories?: number;
      macros?: Macros;
      servingQty?: number;
      servingUnit?: string;
      barcode?: string;
      photoUrl?: string;
      notes?: string;
    }) =>
      apiFetch<{ entry: FoodEntry }>("/api/nutrition/entries", token, {
        method: "POST",
        body: JSON.stringify(entry),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["nutrition", "entries"] });
      queryClient.invalidateQueries({ queryKey: ["nutrition", "log"] });
    },
  });
}

export function useSearchFood(query: string) {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["nutrition", "search", query],
    queryFn: () =>
      apiFetch<{ results: { foodName: string; brandName?: string; calories?: number; macros?: Macros; servingQty?: number; servingUnit?: string }[] }>(
        `/api/nutrition/search?q=${encodeURIComponent(query)}`,
        token
      ),
    enabled: !!token && query.length >= 2,
  });
}

export interface BarcodeFoodResult {
  barcode: string;
  foodName: string;
  brandName?: string;
  servingQty?: number;
  servingUnit?: string;
  calories?: number;
  macros?: {
    proteinG: number;
    carbsG: number;
    fatG: number;
    fiberG?: number;
    sugarG?: number;
  };
  imageUrl?: string;
}

export function useBarcodeLookup() {
  const { token } = useAuth();
  return useMutation({
    mutationFn: (barcode: string) =>
      apiFetch<BarcodeFoodResult>(
        `/api/nutrition/food-search/barcode/${encodeURIComponent(barcode)}`,
        token
      ),
  });
}

// ── Recipes ──

export interface RecipeIngredient {
  foodEntryId?: string;
  name: string;
  quantity: number;
  unit: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG?: number;
}

export interface Recipe {
  id: string;
  name: string;
  description?: string;
  ingredients: RecipeIngredient[];
  servings: number;
  totalCalories: number;
  totalProteinG: number;
  totalCarbsG: number;
  totalFatG: number;
  instructions?: string;
  isPublic: boolean;
  coachId?: string;
  userId: string;
  perServing?: {
    calories: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
  };
  createdAt: string;
  updatedAt: string;
}

export function useRecipes() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["nutrition", "recipes"],
    queryFn: () => apiFetch<Recipe[]>("/api/nutrition/recipes", token),
    enabled: !!token,
  });
}

export function useRecipe(id: string) {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["nutrition", "recipe", id],
    queryFn: () => apiFetch<Recipe>(`/api/nutrition/recipes/${id}`, token),
    enabled: !!token && !!id,
  });
}

export function useCreateRecipe() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (recipe: {
      name: string;
      description?: string;
      ingredients: RecipeIngredient[];
      servings?: number;
      instructions?: string;
      isPublic?: boolean;
    }) =>
      apiFetch<Recipe>("/api/nutrition/recipes", token, {
        method: "POST",
        body: JSON.stringify(recipe),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["nutrition", "recipes"] });
    },
  });
}

export function useDeleteRecipe() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ message: string }>(`/api/nutrition/recipes/${id}`, token, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["nutrition", "recipes"] });
    },
  });
}

export function useLogRecipe() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (recipeId: string) =>
      apiFetch<FoodEntry>(`/api/nutrition/recipes/${recipeId}/log`, token, {
        method: "POST",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["nutrition", "entries"] });
      queryClient.invalidateQueries({ queryKey: ["nutrition", "log"] });
    },
  });
}

export function useImportRecipe() {
  const { token } = useAuth();
  return useMutation({
    mutationFn: (url: string) =>
      apiFetch<{
        name: string;
        ingredients: string[];
        instructions?: string;
        servings?: number;
        imageUrl?: string;
      }>("/api/nutrition/recipes/import", token, {
        method: "POST",
        body: JSON.stringify({ url }),
      }),
  });
}

// ── Frequent / Recent Foods ──

export interface FrequentFood {
  foodName: string;
  brandName?: string;
  count: number;
  lastLogged: string;
  calories?: number;
  macros?: Macros;
}

export function useRecentFoods() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["nutrition", "recent-foods"],
    queryFn: () => apiFetch<FrequentFood[]>("/api/nutrition/food-entries/recent", token),
    enabled: !!token,
  });
}

export function useFrequentFoods() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["nutrition", "frequent-foods"],
    queryFn: () => apiFetch<FrequentFood[]>("/api/nutrition/food-entries/frequent", token),
    enabled: !!token,
  });
}

// ── Copy Day ──

export function useCopyDay() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { fromDate: string; toDate: string }) =>
      apiFetch<{ copied: number; entries: FoodEntry[] }>(
        "/api/nutrition/food-entries/copy-day",
        token,
        { method: "POST", body: JSON.stringify(payload) }
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["nutrition", "entries"] });
      queryClient.invalidateQueries({ queryKey: ["nutrition", "log"] });
    },
  });
}

// ── Fasting ──

export interface FastingSession {
  id: string;
  userId: string;
  startTime: string;
  endTime?: string;
  targetHours: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CurrentFast {
  active: boolean;
  session?: FastingSession;
  elapsedHours?: number;
  remainingHours?: number;
  targetHours?: number;
  endTime?: string;
  percentComplete?: number;
}

export function useCurrentFast() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["nutrition", "fasting", "current"],
    queryFn: () => apiFetch<CurrentFast>("/api/nutrition/fasting/current", token),
    enabled: !!token,
    refetchInterval: 30000, // refresh every 30s
  });
}

export function useFastingHistory() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["nutrition", "fasting", "history"],
    queryFn: () =>
      apiFetch<{ sessions: FastingSession[]; stats: { totalFasts: number; averageHours: number; longestStreak: number } }>(
        "/api/nutrition/fasting/history",
        token
      ),
    enabled: !!token,
  });
}

export function useStartFast() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (targetHours: number) =>
      apiFetch<FastingSession>("/api/nutrition/fasting/start", token, {
        method: "POST",
        body: JSON.stringify({ targetHours }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["nutrition", "fasting"] });
    },
  });
}

export function useStopFast() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiFetch<FastingSession>("/api/nutrition/fasting/stop", token, {
        method: "POST",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["nutrition", "fasting"] });
    },
  });
}

// ── Net Carbs Utility ──

export function netCarbs(carbsG: number, fiberG: number): number {
  return Math.max(0, carbsG - fiberG);
}
