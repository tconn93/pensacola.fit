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
