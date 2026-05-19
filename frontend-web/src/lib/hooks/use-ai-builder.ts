"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api-client";

export interface AiGeneration {
  id: string;
  prompt: string;
  type: "workout" | "meal";
  result: Record<string, unknown>;
  createdAt: string;
  status: "completed" | "generating" | "error";
}

export function useAiHistory() {
  return useQuery<AiGeneration[]>({
    queryKey: ["aiHistory"],
    queryFn: () => api.get("/api/ai/history"),
  });
}

export function useGenerateWorkout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { prompt: string; provider?: string; model?: string }) =>
      api.post("/api/ai/generate-workout", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["aiHistory"] });
    },
  });
}

export function useGenerateMealPlan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { prompt: string; provider?: string; model?: string }) =>
      api.post("/api/ai/generate-meal-plan", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["aiHistory"] });
    },
  });
}
