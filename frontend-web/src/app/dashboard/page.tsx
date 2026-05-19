"use client";

import { useClients } from "@/lib/hooks/use-clients";
import { StatCard } from "@/components/dashboard/stat-card";
import { ClientCard } from "@/components/dashboard/client-card";
import { ProgramCard } from "@/components/dashboard/program-card";
import {
  Users,
  TrendingUp,
  CheckCircle2,
  CalendarCheck,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function DashboardHome() {
  const { data: clients, isLoading } = useClients();

  const activeClients =
    clients?.filter((c) => c.status === "active") ?? [];
  const avgCompliance = activeClients.length
    ? Math.round(
        activeClients.reduce((sum, c) => sum + (c.complianceRate ?? 0), 0) /
          activeClients.length
      )
    : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Welcome back, Coach. Here&apos;s your overview.
          </p>
        </div>
        <Link href="/dashboard/ai-builder">
          <Button className="gap-2">
            <Sparkles className="h-4 w-4" />
            AI Builder
          </Button>
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Clients"
          value={clients?.length ?? 0}
          icon={Users}
        />
        <StatCard
          title="Active Clients"
          value={activeClients.length}
          icon={CheckCircle2}
          trend="up"
          change={`${activeClients.length} currently training`}
        />
        <StatCard
          title="Avg Compliance"
          value={`${avgCompliance}%`}
          icon={TrendingUp}
          trend={avgCompliance >= 80 ? "up" : "down"}
        />
        <StatCard
          title="Today's Sessions"
          value={12}
          icon={CalendarCheck}
          change="4 remaining"
        />
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Link
          href="/dashboard/clients"
          className="rounded-xl border bg-card p-6 shadow-sm hover:shadow-md transition-all flex items-center gap-4"
        >
          <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
            <Users className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold">Manage Clients</h3>
            <p className="text-sm text-muted-foreground">
              View, add, and manage your client roster
            </p>
          </div>
        </Link>
        <Link
          href="/dashboard/ai-builder"
          className="rounded-xl border bg-card p-6 shadow-sm hover:shadow-md transition-all flex items-center gap-4"
        >
          <div className="h-12 w-12 rounded-lg bg-purple-50 flex items-center justify-center">
            <Sparkles className="h-6 w-6 text-purple-600" />
          </div>
          <div>
            <h3 className="font-semibold">AI Program Builder</h3>
            <p className="text-sm text-muted-foreground">
              Generate workout and meal plans with AI
            </p>
          </div>
        </Link>
      </div>

      {/* Recent Clients */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Recent Clients</h2>
          <Link
            href="/dashboard/clients"
            className="text-sm text-primary hover:underline"
          >
            View all
          </Link>
        </div>
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-32 rounded-xl bg-muted animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {clients?.slice(0, 6).map((client) => (
              <ClientCard
                key={client.id}
                id={client.id}
                name={client.profile?.name ?? "Unnamed"}
                email={client.email}
                tags={client.tags}
                complianceRate={client.complianceRate}
                status={client.status as "active" | "pending" | "archived"}
              />
            ))}
            {clients?.length === 0 && (
              <div className="col-span-full text-center py-12 text-muted-foreground">
                <Users className="h-12 w-12 mx-auto mb-3 opacity-30" />
                <p>No clients yet.</p>
                <Link
                  href="/dashboard/clients"
                  className="text-primary text-sm hover:underline mt-1 inline-block"
                >
                  Add your first client
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
