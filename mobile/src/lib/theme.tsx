import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from "react";
import { useAuth } from "./auth-context";
import * as Constants from "expo-constants";

const API_URL = Constants.expoConfig?.extra?.apiUrl ?? "http://localhost:3001";

export interface CustomBadge {
  name: string;
  imageUrl: string | null;
  description: string;
}

export interface BrandingConfig {
  appName: string;
  logoUrl: string | null;
  splashUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  welcomeVideoUrl: string | null;
  customBadges: CustomBadge[];
  brandingTier: "PRO" | "STUDIO";
}

const DEFAULT_BRANDING: BrandingConfig = {
  appName: "Pensacola.Fit",
  logoUrl: null,
  splashUrl: null,
  primaryColor: "#1a73e8",
  secondaryColor: "#34a853",
  accentColor: "#ea4335",
  welcomeVideoUrl: null,
  customBadges: [],
  brandingTier: "PRO",
};

interface ThemeContextType {
  branding: BrandingConfig;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { token, user } = useAuth();
  const [branding, setBranding] = useState<BrandingConfig>(DEFAULT_BRANDING);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchBranding = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const response = await fetch(`${API_URL}/api/branding`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        if (data.branding) {
          setBranding({
            appName: data.branding.appName || DEFAULT_BRANDING.appName,
            logoUrl: data.branding.logoUrl ?? null,
            splashUrl: data.branding.splashUrl ?? null,
            primaryColor: data.branding.primaryColor || DEFAULT_BRANDING.primaryColor,
            secondaryColor: data.branding.secondaryColor || DEFAULT_BRANDING.secondaryColor,
            accentColor: data.branding.accentColor || DEFAULT_BRANDING.accentColor,
            welcomeVideoUrl: data.branding.welcomeVideoUrl ?? null,
            customBadges: data.branding.customBadges || [],
            brandingTier: data.branding.brandingTier || "PRO",
          });
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load branding");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchBranding();
  }, [fetchBranding]);

  const refresh = useCallback(async () => {
    setLoading(true);
    await fetchBranding();
  }, [fetchBranding]);

  return (
    <ThemeContext.Provider value={{ branding, loading, error, refresh }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return { r: 26, g: 115, b: 232 };
  return {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16),
  };
}
