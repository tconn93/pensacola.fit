"use client";

import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { MoreHorizontal, Mail, TrendingUp } from "lucide-react";
import { useRouter } from "next/navigation";

interface ClientCardProps {
  id: string;
  name: string;
  email: string;
  photoUrl?: string | null;
  tags: string[];
  complianceRate?: number;
  status: "active" | "pending" | "archived";
  className?: string;
}

export function ClientCard({
  id,
  name,
  email,
  photoUrl,
  tags,
  complianceRate,
  status,
  className,
}: ClientCardProps) {
  const router = useRouter();

  return (
    <div
      onClick={() => router.push(`/dashboard/clients/${id}`)}
      className={cn(
        "rounded-xl border bg-card p-5 shadow-sm hover:shadow-md cursor-pointer transition-all",
        className
      )}
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <Avatar
            src={photoUrl}
            fallback={name}
            size="md"
          />
          <div>
            <h3 className="font-semibold text-sm">{name}</h3>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Mail className="h-3 w-3" />
              {email}
            </div>
          </div>
        </div>
        <Badge
          variant={
            status === "active"
              ? "success"
              : status === "pending"
              ? "warning"
              : "secondary"
          }
        >
          {status}
        </Badge>
      </div>

      {complianceRate !== undefined && (
        <div className="mt-4 flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-primary" />
          <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all"
              style={{ width: `${complianceRate}%` }}
            />
          </div>
          <span className="text-xs font-medium">{complianceRate}%</span>
        </div>
      )}

      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-3">
          {tags.slice(0, 3).map((tag) => (
            <Badge key={tag} variant="secondary" className="text-xs">
              {tag}
            </Badge>
          ))}
          {tags.length > 3 && (
            <Badge variant="outline" className="text-xs">
              +{tags.length - 3}
            </Badge>
          )}
        </div>
      )}
    </div>
  );
}
