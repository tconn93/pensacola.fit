"use client";

import { Bell, Search, LogOut } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";

interface TopBarProps {
  sidebarCollapsed: boolean;
  coachName?: string;
  coachPhotoUrl?: string | null;
}

export function TopBar({
  sidebarCollapsed,
  coachName = "Coach",
  coachPhotoUrl,
}: TopBarProps) {
  const { logout } = useAuth();
  const router = useRouter();

  return (
    <header
      className="h-16 border-b bg-white flex items-center justify-between px-6 sticky top-0 z-20"
      style={{
        marginLeft: sidebarCollapsed ? "4rem" : "16rem",
      }}
    >
      <div className="flex items-center gap-4 flex-1">
        <div className="relative w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search clients..."
            className="pl-9 h-9 text-sm"
          />
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Notifications */}
        <button className="relative p-2 rounded-lg hover:bg-gray-100 transition-colors">
          <Bell className="h-5 w-5 text-gray-600" />
          <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-red-500" />
        </button>

        {/* Coach Profile Dropdown */}
        <DropdownMenu
          align="right"
          trigger={
            <button className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-gray-100 transition-colors">
              <Avatar
                src={coachPhotoUrl}
                fallback={coachName}
                size="sm"
              />
              <span className="text-sm font-medium text-gray-700 hidden sm:block">
                {coachName}
              </span>
            </button>
          }
        >
          <DropdownMenuItem onClick={() => router.push("/dashboard/settings/profile")}>
            Profile Settings
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => router.push("/dashboard/settings/billing")}>
            Billing
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            destructive
            onClick={async () => {
              await logout();
              router.push("/");
            }}
          >
            <LogOut className="h-4 w-4 mr-2" />
            Sign Out
          </DropdownMenuItem>
        </DropdownMenu>
      </div>
    </header>
  );
}
