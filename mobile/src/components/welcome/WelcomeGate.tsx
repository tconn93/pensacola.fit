import React, { useEffect, useState, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/theme";
import WelcomeVideoModal from "./WelcomeVideoModal";

const WELCOME_VIDEO_KEY = "@pensacola_fit_has_seen_welcome_video";

interface WelcomeGateProps {
  children: ReactNode;
}

export function WelcomeGate({ children }: WelcomeGateProps) {
  const { user, loading: authLoading } = useAuth();
  const { branding, loading: brandingLoading } = useTheme();
  const [showWelcome, setShowWelcome] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    async function check() {
      if (authLoading || brandingLoading) return;

      // Only show welcome if authenticated, branding has video, and user hasn't seen it
      if (!user) {
        setChecking(false);
        return;
      }

      const videoUrl = branding.welcomeVideoUrl;
      if (!videoUrl) {
        setChecking(false);
        return;
      }

      try {
        const hasSeen = await AsyncStorage.getItem(WELCOME_VIDEO_KEY);
        if (hasSeen === "true") {
          setChecking(false);
          return;
        }
        setShowWelcome(true);
      } catch {
        // If AsyncStorage fails, still show the video
        setShowWelcome(true);
      } finally {
        setChecking(false);
      }
    }

    check();
  }, [user, authLoading, brandingLoading, branding.welcomeVideoUrl]);

  const handleComplete = async () => {
    try {
      await AsyncStorage.setItem(WELCOME_VIDEO_KEY, "true");
    } catch {
      // Silently fail - will show again next time
    }
    setShowWelcome(false);
  };

  // Don't show children until we've checked
  if (checking) {
    return <>{children}</>;
  }

  return (
    <>
      {children}
      {showWelcome && branding.welcomeVideoUrl && (
        <WelcomeVideoModal
          visible={showWelcome}
          videoUrl={branding.welcomeVideoUrl}
          onComplete={handleComplete}
        />
      )}
    </>
  );
}
