import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "./auth-context";
import { apiFetch } from "./api-client";

// ── Types ──

export interface BodyMeasurements {
  chest?: number;
  waist?: number;
  hips?: number;
  arms?: number;
  thighs?: number;
  calves?: number;
}

export interface Progress {
  id: string;
  userId: string;
  date: string;
  weight: number | null;
  bodyFat: number | null;
  measurements: BodyMeasurements | null;
  photos: string[];
  notes: string | null;
}

export interface WeeklyReport {
  id: string;
  clientId: string;
  coachId: string;
  weekStart: string;
  complianceRate: number | null;
  workoutsCompleted: number;
  workoutsAssigned: number;
  habitsCompleted: number;
  habitsAssigned: number;
  nutritionScore: number | null;
  weightChange: number | null;
  summary: string | null;
  coachFeedback: string | null;
}

export interface CheckIn {
  id: string;
  clientId: string;
  coachId: string;
  date: string;
  weekStart: string;
  overallFeeling: number | null;
  energyLevel: number | null;
  sleepQuality: number | null;
  stressLevel: number | null;
  appetite: number | null;
  adherenceNotes: string | null;
  wins: string | null;
  struggles: string | null;
  coachNotes: string | null;
  isCompleted: boolean;
}

export interface BadgeItem {
  id: string;
  emoji: string;
  name: string;
  description: string;
  earned: boolean;
  progress?: { current: number; target: number; label: string };
}

// ── Hooks ──

export function useProgress() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["progress"],
    queryFn: () => apiFetch<{ entries: Progress[] }>("/api/progress", token),
    enabled: !!token,
  });
}

export function useAddProgress() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: {
      weight?: number;
      bodyFat?: number;
      measurements?: BodyMeasurements;
      notes?: string;
    }) =>
      apiFetch<{ entry: Progress }>("/api/progress", token, {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["progress"] });
    },
  });
}

export function useWeeklyReports() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["progress", "reports"],
    queryFn: () => apiFetch<{ reports: WeeklyReport[] }>("/api/progress/reports", token),
    enabled: !!token,
  });
}

export function useCheckIns() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["progress", "checkins"],
    queryFn: () => apiFetch<{ checkIns: CheckIn[] }>("/api/progress/checkins", token),
    enabled: !!token,
  });
}

export function useSubmitCheckIn() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: {
      overallFeeling?: number;
      energyLevel?: number;
      sleepQuality?: number;
      stressLevel?: number;
      appetite?: number;
      adherenceNotes?: string;
      wins?: string;
      struggles?: string;
    }) =>
      apiFetch<{ checkIn: CheckIn }>("/api/progress/checkins", token, {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["progress", "checkins"] });
    },
  });
}

export function useHabits() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["habits"],
    queryFn: () =>
      apiFetch<{
        habits: {
          id: string;
          name: string;
          category: string;
          targetValue: number;
          unit: string;
          currentValue: number;
          streak: number;
        }[];
      }>("/api/habits", token),
    enabled: !!token,
  });
}

export function useLogHabit() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      habitId,
      value,
      date,
    }: {
      habitId: string;
      value: number;
      date: string;
    }) =>
      apiFetch<{ success: boolean }>("/api/habits/log", token, {
        method: "POST",
        body: JSON.stringify({ habitId, value, date }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["habits"] });
    },
  });
}

export function useBadges(userId: string | null) {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["badges", userId],
    queryFn: () => apiFetch<{ badges: BadgeItem[] }>(`/api/badges/${userId}`, token),
    enabled: !!token && !!userId,
  });
}

export interface CheckinStatus {
  cadenceDays: number;
  lastCheckinDate: string | null;
  daysSinceLastCheckin: number | null;
  nextCheckinDue: string | null;
  isOverdue: boolean;
  streak: number;
  totalCheckIns: number;
  reminderSent: boolean;
}

export function useCheckinStatus() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["checkin-status"],
    queryFn: () => apiFetch<CheckinStatus>("/api/checkin-status", token),
    enabled: !!token,
  });
}
