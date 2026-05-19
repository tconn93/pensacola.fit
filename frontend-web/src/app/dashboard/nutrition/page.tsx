"use client";

import { ProgramCard } from "@/components/dashboard/program-card";
import { Button } from "@/components/ui/button";
import { Plus, Sparkles, Apple } from "lucide-react";
import Link from "next/link";

export default function NutritionPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Nutrition</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Meal plans and nutrition tracking for your clients
          </p>
        </div>
        <Link href="/dashboard/ai-builder">
          <Button className="gap-2">
            <Sparkles className="h-4 w-4" />
            Create Meal Plan with AI
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <ProgramCard id="n1" name="2000 Cal High Protein" type="nutrition" clientName="Jane Smith" lastUpdated="3 days ago" />
        <ProgramCard id="n2" name="Keto Cutting Plan" type="nutrition" clientName="Mike Johnson" lastUpdated="5 days ago" />
        <ProgramCard id="n3" name="Vegetarian Bulk Plan" type="nutrition" clientName="Sarah Lee" lastUpdated="1 week ago" />
        <ProgramCard id="n4" name="Meal Prep Template" type="nutrition" isTemplate lastUpdated="1 month ago" />
      </div>

      {false && (
        <div className="text-center py-20">
          <Apple className="h-16 w-16 mx-auto mb-4 text-gray-300" />
          <h3 className="text-lg font-semibold text-gray-600">No meal plans yet</h3>
          <p className="text-muted-foreground mt-1 mb-4">
            Create your first meal plan using the AI Builder
          </p>
          <Link href="/dashboard/ai-builder">
            <Button className="gap-2">
              <Sparkles className="h-4 w-4" /> Create with AI
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
}
