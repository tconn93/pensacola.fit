"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";
import { Sidebar } from "@/components/dashboard/sidebar";
import { TopBar } from "@/components/dashboard/topbar";
import { BrandingProvider } from "@/components/dashboard/branding-provider";
import { ToastProvider } from "@/components/ui/toast";
import { initApiClient } from "@/lib/api-client";
import { useBranding } from "@/lib/hooks/use-branding";
import { useCoachProfile } from "@/lib/hooks/use-coach";

function DashboardInner({ children }: { children: React.ReactNode }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { data: branding } = useBranding();
  const { data: profile } = useCoachProfile();

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
        logoUrl={branding?.logoUrl}
        appName={branding?.appName ?? "Pensacola.Fit"}
      />
      <TopBar
        sidebarCollapsed={sidebarCollapsed}
        coachName={profile?.displayName ?? "Coach"}
        coachPhotoUrl={profile?.photoUrl}
      />
      <main
        className="pt-4 pb-8 transition-all duration-300"
        style={{
          marginLeft: sidebarCollapsed ? "4rem" : "16rem",
        }}
      >
        <div className="px-6 max-w-7xl mx-auto">{children}</div>
      </main>
    </div>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { token, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!token) {
      router.replace("/auth/login");
    }
  }, [token, loading, router]);

  useEffect(() => {
    if (token) {
      initApiClient(() => token);
    }
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!token) return null;

  return (
    <ToastProvider>
      <BrandingProvider>
        <DashboardInner>{children}</DashboardInner>
      </BrandingProvider>
    </ToastProvider>
  );
}
