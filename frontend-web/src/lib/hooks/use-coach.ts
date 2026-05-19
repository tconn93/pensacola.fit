"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api-client";

export interface CoachProfile {
  id: string;
  displayName: string;
  bio: string | null;
  photoUrl: string | null;
  certifications: string[];
  specialties: string[];
  notificationPrefs: {
    email: boolean;
    push: boolean;
    clientCheckIns: boolean;
    weeklyReports: boolean;
  };
  aiProvider: "openai" | "anthropic" | "google" | string;
  defaultAiModel: string;
}

export function useCoachProfile() {
  return useQuery<CoachProfile>({
    queryKey: ["coachProfile"],
    queryFn: () => api.get("/api/coach/profile"),
  });
}

export function useUpdateCoachProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<CoachProfile>) =>
      api.put("/api/coach/profile", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["coachProfile"] });
    },
  });
}
