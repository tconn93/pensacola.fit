"use client";

import { cn } from "@/lib/utils";
import { Smartphone, Monitor, Moon, Sun } from "lucide-react";

interface LivePreviewProps {
  appName: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  logoUrl?: string | null;
  className?: string;
}

export function LivePreview({
  appName,
  primaryColor,
  secondaryColor,
  accentColor,
  logoUrl,
  className,
}: LivePreviewProps) {
  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Live Preview</h3>
        <div className="flex items-center gap-1 bg-muted rounded-lg p-0.5">
          <button
            className="p-1.5 rounded-md bg-background shadow-sm"
            title="Mobile view"
          >
            <Smartphone className="h-3.5 w-3.5" />
          </button>
          <button
            className="p-1.5 rounded-md text-muted-foreground"
            title="Desktop view"
          >
            <Monitor className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Mobile Preview Frame */}
      <div className="mx-auto w-[280px] rounded-[2rem] border-[6px] border-gray-800 bg-white overflow-hidden shadow-xl">
        {/* Status Bar */}
        <div
          className="h-8 px-4 flex items-center justify-between text-[10px] text-white font-medium"
          style={{ backgroundColor: primaryColor }}
        >
          <span>9:41</span>
          <span>{appName}</span>
          <span>100%</span>
        </div>

        {/* Header */}
        <div
          className="h-12 px-4 flex items-center border-b"
          style={{ borderColor: primaryColor + "30" }}
        >
          {logoUrl ? (
            <img
              src={logoUrl}
              alt={appName}
              className="h-6 w-6 rounded object-cover"
            />
          ) : (
            <div
              className="h-6 w-6 rounded flex items-center justify-center text-[10px] font-bold text-white"
              style={{ backgroundColor: primaryColor }}
            >
              {appName.slice(0, 2).toUpperCase()}
            </div>
          )}
          <span
            className="ml-2 text-sm font-bold"
            style={{ color: primaryColor }}
          >
            {appName}
          </span>
        </div>

        {/* Content */}
        <div className="p-4 space-y-3">
          {/* Welcome Card */}
          <div
            className="rounded-xl p-4 text-white"
            style={{
              background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})`,
            }}
          >
            <p className="text-xs opacity-90">Today&apos;s Workout</p>
            <p className="text-sm font-bold mt-1">Upper Body Strength</p>
            <p className="text-[10px] opacity-80 mt-1">4 exercises - 45 min</p>
          </div>

          {/* Color Swatches */}
          <div className="flex gap-2">
            <div
              className="flex-1 h-8 rounded-lg flex items-center justify-center text-[10px] font-medium text-white"
              style={{ backgroundColor: primaryColor }}
            >
              Primary
            </div>
            <div
              className="flex-1 h-8 rounded-lg flex items-center justify-center text-[10px] font-medium text-white"
              style={{ backgroundColor: secondaryColor }}
            >
              Secondary
            </div>
            <div
              className="flex-1 h-8 rounded-lg flex items-center justify-center text-[10px] font-medium text-white"
              style={{ backgroundColor: accentColor }}
            >
              Accent
            </div>
          </div>

          {/* Navigation Bar */}
          <div className="flex justify-around pt-2 border-t">
            {[
              { icon: "Home", active: true },
              { icon: "Workout", active: false },
              { icon: "Nutrition", active: false },
              { icon: "Profile", active: false },
            ].map((item) => (
              <div
                key={item.icon}
                className="flex flex-col items-center gap-0.5"
              >
                <div
                  className="h-1.5 w-5 rounded-full"
                  style={{
                    backgroundColor: item.active ? primaryColor : "#E5E7EB",
                  }}
                />
                <span
                  className="text-[8px]"
                  style={{
                    color: item.active ? primaryColor : "#9CA3AF",
                  }}
                >
                  {item.icon}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
