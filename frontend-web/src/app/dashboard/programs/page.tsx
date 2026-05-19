"use client";

import { ProgramCard } from "@/components/dashboard/program-card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useState } from "react";
import { Plus, Sparkles, Library } from "lucide-react";
import Link from "next/link";

export default function ProgramsPage() {
  const [tab, setTab] = useState("all");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Programs</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Workout and nutrition programs for your clients
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/dashboard/programs/templates">
            <Button variant="outline" className="gap-2">
              <Library className="h-4 w-4" />
              Template Library
            </Button>
          </Link>
          <Link href="/dashboard/ai-builder">
            <Button className="gap-2">
              <Sparkles className="h-4 w-4" />
              Create with AI
            </Button>
          </Link>
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="workout">Workouts</TabsTrigger>
          <TabsTrigger value="nutrition">Nutrition</TabsTrigger>
          <TabsTrigger value="templates">Templates</TabsTrigger>
        </TabsList>

        <TabsContent value="all">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
            <ProgramCard id="1" name="12-Week Hypertrophy" type="workout" durationWeeks={12} clientName="Jane Smith" lastUpdated="2 days ago" />
            <ProgramCard id="2" name="Upper/Lower Split" type="workout" durationWeeks={8} clientName="John Doe" lastUpdated="1 week ago" />
            <ProgramCard id="3" name="2000 Cal High Protein" type="nutrition" clientName="Jane Smith" lastUpdated="3 days ago" />
            <ProgramCard id="4" name="Keto Cutting Plan" type="nutrition" clientName="Mike Johnson" lastUpdated="5 days ago" />
            <ProgramCard id="5" name="Beginner Full Body" type="workout" durationWeeks={6} isTemplate lastUpdated="2 weeks ago" />
            <ProgramCard id="6" name="Meal Prep Template" type="nutrition" isTemplate lastUpdated="1 month ago" />
          </div>
        </TabsContent>
        <TabsContent value="workout">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
            <ProgramCard id="1" name="12-Week Hypertrophy" type="workout" durationWeeks={12} clientName="Jane Smith" lastUpdated="2 days ago" />
            <ProgramCard id="2" name="Upper/Lower Split" type="workout" durationWeeks={8} clientName="John Doe" lastUpdated="1 week ago" />
            <ProgramCard id="5" name="Beginner Full Body" type="workout" durationWeeks={6} isTemplate lastUpdated="2 weeks ago" />
          </div>
        </TabsContent>
        <TabsContent value="nutrition">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
            <ProgramCard id="3" name="2000 Cal High Protein" type="nutrition" clientName="Jane Smith" lastUpdated="3 days ago" />
            <ProgramCard id="4" name="Keto Cutting Plan" type="nutrition" clientName="Mike Johnson" lastUpdated="5 days ago" />
            <ProgramCard id="6" name="Meal Prep Template" type="nutrition" isTemplate lastUpdated="1 month ago" />
          </div>
        </TabsContent>
        <TabsContent value="templates">
          <div className="text-center py-12 mt-4 border-2 border-dashed rounded-xl">
            <Library className="h-12 w-12 mx-auto mb-3 text-muted-foreground" />
            <h3 className="text-lg font-semibold text-gray-600">Browse the Template Library</h3>
            <p className="text-sm text-muted-foreground mt-1 mb-4">
              30+ pre-built workout programs ready to copy, customize, and assign.
            </p>
            <Link href="/dashboard/programs/templates">
              <Button>
                <Library className="h-4 w-4 mr-2" /> Open Template Library
              </Button>
            </Link>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
