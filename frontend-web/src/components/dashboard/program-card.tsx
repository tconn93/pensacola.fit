"use client";

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, User } from "lucide-react";

interface ProgramCardProps {
  id: string;
  name: string;
  description?: string;
  type: "workout" | "nutrition";
  durationWeeks?: number;
  clientName?: string;
  lastUpdated?: string;
  isTemplate?: boolean;
  className?: string;
  onClick?: () => void;
}

export function ProgramCard({
  name,
  description,
  type,
  durationWeeks,
  clientName,
  lastUpdated,
  isTemplate,
  className,
  onClick,
}: ProgramCardProps) {
  return (
    <div
      onClick={onClick}
      className={cn(
        "rounded-xl border bg-card p-5 shadow-sm hover:shadow-md transition-all",
        onClick && "cursor-pointer",
        className
      )}
    >
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-semibold">{name}</h3>
            {isTemplate && (
              <Badge variant="outline" className="text-xs">
                Template
              </Badge>
            )}
          </div>
          {description && (
            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
              {description}
            </p>
          )}
        </div>
        <Badge variant={type === "workout" ? "default" : "secondary"}>
          {type === "workout" ? "Workout" : "Nutrition"}
        </Badge>
      </div>

      <div className="flex items-center gap-4 mt-4 text-xs text-muted-foreground">
        {durationWeeks && (
          <span className="flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" />
            {durationWeeks} weeks
          </span>
        )}
        {clientName && (
          <span className="flex items-center gap-1">
            <User className="h-3.5 w-3.5" />
            {clientName}
          </span>
        )}
        {lastUpdated && (
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {lastUpdated}
          </span>
        )}
      </div>
    </div>
  );
}
