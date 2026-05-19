"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api-client";

export interface CustomBadge {
  name: string;
  imageUrl: string | null;
  description: string;
}

export interface BrandingConfig {
  id: string;
  gymId: string;
  appName: string;
  logoUrl: string | null;
  splashUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor?: string;
  textColor?: string;
  welcomeVideoUrl: string | null;
  customBadges: CustomBadge[];
  brandingTier: "PRO" | "STUDIO";
  iosAppStoreUrl: string | null;
  androidAppStoreUrl: string | null;
  navIconStyle?: "filled" | "outlined";
  animationsEnabled?: boolean;
}

export function useBranding() {
  return useQuery<BrandingConfig>({
    queryKey: ["branding"],
    queryFn: () => api.get("/api/branding"),
  });
}

export function useUpdateBranding() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<BrandingConfig>) =>
      api.put("/api/branding", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["branding"] });
    },
  });
}
