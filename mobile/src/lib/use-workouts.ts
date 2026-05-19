import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "./auth-context";
import { apiFetch } from "./api-client";

// ── Types ──

export interface ExerciseItem {
  name: string;
  sets: number;
  reps: number;
  rest?: number;
  videoUrl?: string;
  exerciseId?: string;
}

export interface WorkoutSchedule {
  durationWeeks: number;
  days: { dayOfWeek: number; workouts: number }[];
}

export interface WorkoutPlan {
  id: string;
  userId: string;
  name: string;
  description: string | null;
  exercises: ExerciseItem[];
  schedule: WorkoutSchedule;
  coachId: string | null;
  isTemplate: boolean;
  generatedAt: string;
  updatedAt: string;
}

export interface CompletedSet {
  reps: number;
  weight?: number;
}

export interface CompletedExercise {
  exerciseIndex: number;
  setsCompleted: CompletedSet[];
}

export interface WorkoutSession {
  id: string;
  planId: string;
  userId: string;
  date: string;
  completedExercises: CompletedExercise[];
  duration: number | null;
  photos: string[];
  notes: string | null;
  rpe: number | null;
  completedAt: string | null;
  createdAt: string;
  plan?: WorkoutPlan;
}

export interface Exercise {
  id: string;
  name: string;
  description: string | null;
  muscleGroups: string[];
  equipment: string[];
  videoUrl: string | null;
  instructions: string[];
  difficulty: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
  isCustom: boolean;
}

// ── Hooks ──

export function useWorkoutPlans() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["workouts", "plans"],
    queryFn: () => apiFetch<{ plans: WorkoutPlan[] }>("/api/workouts/plans", token),
    enabled: !!token,
  });
}

export function useWorkoutPlan(id: string) {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["workouts", "plan", id],
    queryFn: () => apiFetch<{ plan: WorkoutPlan }>(`/api/workouts/plans/${id}`, token),
    enabled: !!token && !!id,
  });
}

export function useWorkoutSessions(planId?: string) {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["workouts", "sessions", planId],
    queryFn: () =>
      apiFetch<{ sessions: WorkoutSession[] }>(
        `/api/workouts/sessions${planId ? `?planId=${planId}` : ""}`,
        token
      ),
    enabled: !!token,
  });
}

export function useWorkoutSession(sessionId: string) {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["workouts", "session", sessionId],
    queryFn: () => apiFetch<{ session: WorkoutSession }>(`/api/workouts/sessions/${sessionId}`, token),
    enabled: !!token && !!sessionId,
  });
}

export function useStartWorkoutSession() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (planId: string) =>
      apiFetch<{ session: WorkoutSession }>("/api/workouts/sessions", token, {
        method: "POST",
        body: JSON.stringify({ planId }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workouts", "sessions"] });
    },
  });
}

export function useLogExerciseSet() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      sessionId,
      exerciseIndex,
      setsCompleted,
    }: {
      sessionId: string;
      exerciseIndex: number;
      setsCompleted: CompletedSet[];
    }) =>
      apiFetch<{ session: WorkoutSession }>(`/api/workouts/sessions/${sessionId}/log`, token, {
        method: "POST",
        body: JSON.stringify({ exerciseIndex, setsCompleted }),
      }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["workouts", "session", variables.sessionId] });
    },
  });
}

export function useCompleteWorkoutSession() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      sessionId,
      duration,
      rpe,
      notes,
    }: {
      sessionId: string;
      duration: number;
      rpe: number;
      notes?: string;
    }) =>
      apiFetch<{ session: WorkoutSession }>(`/api/workouts/sessions/${sessionId}/complete`, token, {
        method: "POST",
        body: JSON.stringify({ duration, rpe, notes }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workouts"] });
    },
  });
}

export function useExercises(filters?: {
  muscleGroup?: string;
  equipment?: string;
  difficulty?: string;
  search?: string;
}) {
  const { token } = useAuth();
  const params = new URLSearchParams();
  if (filters?.muscleGroup) params.set("muscleGroup", filters.muscleGroup);
  if (filters?.equipment) params.set("equipment", filters.equipment);
  if (filters?.difficulty) params.set("difficulty", filters.difficulty);
  if (filters?.search) params.set("search", filters.search);

  const qs = params.toString();
  return useQuery({
    queryKey: ["exercises", filters],
    queryFn: () =>
      apiFetch<{ exercises: Exercise[] }>(`/api/exercises${qs ? `?${qs}` : ""}`, token),
    enabled: !!token,
  });
}

export function useTodayWorkout() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["workouts", "today"],
    queryFn: () =>
      apiFetch<{ plan: WorkoutPlan | null; session: WorkoutSession | null }>(
        "/api/workouts/today",
        token
      ),
    enabled: !!token,
  });
}
