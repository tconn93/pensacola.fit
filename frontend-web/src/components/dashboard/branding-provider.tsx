"use client";

import * as React from "react";
import { useBranding } from "@/lib/hooks/use-branding";

interface BrandingProviderProps {
  children: React.ReactNode;
}

export function BrandingProvider({ children }: BrandingProviderProps) {
  const { data } = useBranding();

  React.useEffect(() => {
    if (!data) return;
    const root = document.documentElement;

    const hexToHsl = (hex: string) => {
      const r = parseInt(hex.slice(1, 3), 16) / 255;
      const g = parseInt(hex.slice(3, 5), 16) / 255;
      const b = parseInt(hex.slice(5, 7), 16) / 255;
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      let h = 0;
      let s = 0;
      const l = (max + min) / 2;
      if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
          case r:
            h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
            break;
          case g:
            h = ((b - r) / d + 2) / 6;
            break;
          case b:
            h = ((r - g) / d + 4) / 6;
            break;
        }
      }
      return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
    };

    const p = hexToHsl(data.primaryColor);
    const s = hexToHsl(data.secondaryColor);
    const a = hexToHsl(data.accentColor);
    const bg = data.backgroundColor ? hexToHsl(data.backgroundColor) : "0 0% 100%";
    const fg = data.textColor ? hexToHsl(data.textColor) : "222.2 84% 4.9%";

    root.style.setProperty("--brand-primary", p);
    root.style.setProperty("--brand-secondary", s);
    root.style.setProperty("--brand-accent", a);
    root.style.setProperty("--brand-background", bg);
    root.style.setProperty("--brand-foreground", fg);

    // Map brand colors to primary/secondary/accent for components that use them
    root.style.setProperty("--primary", p);
    root.style.setProperty("--secondary", s);
    root.style.setProperty("--accent", a);
  }, [data]);

  return <>{children}</>;
}
