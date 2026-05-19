import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "./auth-context";
import { apiFetch } from "./api-client";

// ── Types ──

export interface PrepTask {
  description: string;
  timeOfDay: string;
  completed: boolean;
  prepAdvice?: string;
  timeEstimate?: string;
}

export interface MealPrepTask {
  id: string;
  userId: string;
  mealPlanId: string | null;
  date: string;
  mealType: "dinner" | "lunch" | "breakfast";
  tasks: PrepTask[];
  isComplete: boolean;
  createdAt: string;
  updatedAt: string;
}

// ── Hooks ──

export function useTodayPrepGuide() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["prep", "today"],
    queryFn: () =>
      apiFetch<{ prepTasks: MealPrepTask[] }>("/api/prep/today", token),
    enabled: !!token,
  });
}

export function usePrepGuide(date: string) {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["prep", date],
    queryFn: () =>
      apiFetch<{ prepTasks: MealPrepTask[] }>(`/api/prep?date=${date}`, token),
    enabled: !!token && !!date,
  });
}

export function useTogglePrepTask() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      prepId,
      taskIndex,
      completed,
    }: {
      prepId: string;
      taskIndex: number;
      completed: boolean;
    }) =>
      apiFetch<{ prepTask: MealPrepTask }>(
        `/api/prep/${prepId}/tasks/${taskIndex}`,
        token,
        {
          method: "PATCH",
          body: JSON.stringify({ completed }),
        }
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["prep"] });
    },
  });
}

export function useCompletePrepGuide() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (prepId: string) =>
      apiFetch<{ prepTask: MealPrepTask }>(`/api/prep/${prepId}/complete`, token, {
        method: "POST",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["prep"] });
    },
  });
}
