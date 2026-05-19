"use client";

import { StatCard } from "@/components/dashboard/stat-card";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useState } from "react";
import { TrendingUp, Users, Target, Activity, Dumbbell, Apple } from "lucide-react";

export default function AnalyticsPage() {
  const [tab, setTab] = useState("overview");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Track client progress and business performance
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Clients" value="24" icon={Users} change="+3 this month" trend="up" />
        <StatCard title="Avg Compliance" value="78%" icon={Target} change="+5% vs last month" trend="up" />
        <StatCard title="Workouts Completed" value="342" icon={Dumbbell} change="This month" trend="up" />
        <StatCard title="Client Retention" value="92%" icon={Activity} change="-2% vs last month" trend="down" />
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="compliance">Compliance</TabsTrigger>
          <TabsTrigger value="growth">Growth</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-4">
            <Card>
              <CardHeader>
                <CardTitle>Client Compliance Trend</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64 flex items-end justify-between gap-2 px-4">
                  {["Jan", "Feb", "Mar", "Apr", "May", "Jun"].map((month, i) => {
                    const vals = [72, 68, 75, 74, 78, 82];
                    return (
                      <div key={month} className="flex flex-col items-center gap-1 flex-1">
                        <span className="text-xs font-medium">{vals[i]}%</span>
                        <div
                          className="w-full bg-primary rounded-t-md transition-all"
                          style={{ height: `${vals[i] * 2}px` }}
                        />
                        <span className="text-xs text-muted-foreground">{month}</span>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Top Performing Clients</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {[
                  { name: "Jane Smith", compliance: 96 },
                  { name: "John Doe", compliance: 91 },
                  { name: "Sarah Lee", compliance: 88 },
                  { name: "Mike Johnson", compliance: 85 },
                ].map((c, i) => (
                  <div key={c.name} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold text-muted-foreground w-4">#{i + 1}</span>
                      <span className="text-sm font-medium">{c.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-24 h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 rounded-full"
                          style={{ width: `${c.compliance}%` }}
                        />
                      </div>
                      <span className="text-sm font-semibold">{c.compliance}%</span>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="compliance">
          <div className="mt-4 text-center py-20 text-muted-foreground">
            <Target className="h-16 w-16 mx-auto mb-4 text-gray-300" />
            <h3 className="text-lg font-semibold text-gray-600">Detailed compliance reports</h3>
            <p className="mt-1">Per-client and per-program compliance data will display here.</p>
          </div>
        </TabsContent>

        <TabsContent value="growth">
          <div className="mt-4 text-center py-20 text-muted-foreground">
            <TrendingUp className="h-16 w-16 mx-auto mb-4 text-gray-300" />
            <h3 className="text-lg font-semibold text-gray-600">Growth analytics</h3>
            <p className="mt-1">Client acquisition and retention metrics will display here.</p>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
