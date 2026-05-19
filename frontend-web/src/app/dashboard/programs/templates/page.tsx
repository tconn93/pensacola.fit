"use client";

import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { useClients } from "@/lib/hooks/use-clients";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Search,
  Copy,
  UserPlus,
  Dumbbell,
  Clock,
  BarChart3,
  X,
  Loader2,
  ArrowLeft,
  Calendar,
  Tag,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

// ── Types ──

interface TemplateExercise {
  name: string;
  sets: number;
  reps: string;
  restSeconds: number;
}

interface TemplateDay {
  dayOfWeek: number;
  workouts: string[];
}

interface TemplateSchedule {
  durationWeeks: number;
  days: TemplateDay[];
}

interface Template {
  id: string;
  name: string;
  description: string | null;
  category: string | null;
  tags: string[];
  difficulty: string | null;
  isTemplate: boolean;
  isSystemTemplate: boolean;
  exercises: TemplateExercise[];
  schedule: TemplateSchedule;
  generatedAt: string;
  coachId: string | null;
}

interface TemplatesResponse {
  data: Template[];
  nextCursor: string | null;
}

// ── Constants ──

const CATEGORIES = [
  { value: "strength", label: "Strength" },
  { value: "hypertrophy", label: "Hypertrophy" },
  { value: "weight_loss", label: "Weight Loss" },
  { value: "bodyweight", label: "Home / Minimal Equipment" },
  { value: "sports_performance", label: "Sports Performance" },
  { value: "general_fitness", label: "General Fitness" },
  { value: "rehab", label: "Rehab / Prehab" },
];

const DIFFICULTIES = [
  { value: "BEGINNER", label: "Beginner" },
  { value: "INTERMEDIATE", label: "Intermediate" },
  { value: "ADVANCED", label: "Advanced" },
];

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const DIFFICULTY_VARIANT: Record<string, "success" | "warning" | "info"> = {
  BEGINNER: "success",
  INTERMEDIATE: "warning",
  ADVANCED: "info",
};

// ── Page ──

export default function TemplateLibraryPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  // Filters
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  // Detail modal
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);

  // Assign dialog
  const [assignTarget, setAssignTarget] = useState<Template | null>(null);
  const [selectedClientIds, setSelectedClientIds] = useState<string[]>([]);

  // Fetch templates
  const queryParams = useMemo(() => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (selectedCategory) params.set("category", selectedCategory);
    if (selectedDifficulty) params.set("difficulty", selectedDifficulty);
    if (selectedTags.length > 0) params.set("tags", selectedTags.join(","));
    params.set("limit", "50");
    return params.toString();
  }, [search, selectedCategory, selectedDifficulty, selectedTags]);

  const { data, isLoading } = useQuery<TemplatesResponse>({
    queryKey: ["templates", queryParams],
    queryFn: () => api.get(`/api/workouts/templates?${queryParams}`),
  });

  const templates = data?.data ?? [];

  // Fetch clients (for assign dialog)
  const { data: clients } = useClients();

  // Copy mutation
  const copyMutation = useMutation({
    mutationFn: (id: string) => api.post(`/api/workouts/templates/${id}/copy`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["templates"] });
      addToast({ title: "Template copied to My Programs", variant: "success" });
      setSelectedTemplate(null);
    },
    onError: (err: Error) => {
      addToast({ title: err.message || "Failed to copy template", variant: "destructive" });
    },
  });

  // Assign mutation
  const assignMutation = useMutation({
    mutationFn: ({ id, clientIds }: { id: string; clientIds: string[] }) =>
      api.post(`/api/workouts/templates/${id}/assign`, { clientIds }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["templates"] });
      addToast({ title: "Template assigned to client(s)", variant: "success" });
      setAssignTarget(null);
      setSelectedClientIds([]);
    },
    onError: (err: Error) => {
      addToast({ title: err.message || "Failed to assign template", variant: "destructive" });
    },
  });

  // Toggle tag filter
  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  // Available tags from all templates
  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    templates.forEach((t) => t.tags?.forEach((tag) => tagSet.add(tag)));
    return Array.from(tagSet).sort();
  }, [templates]);

  const exerciseCount = (t: Template) => t.exercises?.length ?? 0;
  const workoutDays = (t: Template) => t.schedule?.days?.length ?? 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Link
          href="/dashboard/programs"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary mb-3"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Programs
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">Template Library</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Browse pre-built workout programs. Copy, customize, and assign to your clients.
        </p>
      </div>

      {/* Search + Filters */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search templates by name or description..."
            className="pl-10"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {/* Category filter */}
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => (
              <Badge
                key={cat.value}
                variant={selectedCategory === cat.value ? "default" : "outline"}
                className="cursor-pointer"
                onClick={() =>
                  setSelectedCategory(selectedCategory === cat.value ? "" : cat.value)
                }
              >
                {cat.label}
              </Badge>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {/* Difficulty filter */}
          <div className="flex flex-wrap gap-1.5">
            {DIFFICULTIES.map((d) => (
              <Badge
                key={d.value}
                variant={selectedDifficulty === d.value ? "default" : "outline"}
                className="cursor-pointer"
                onClick={() =>
                  setSelectedDifficulty(selectedDifficulty === d.value ? "" : d.value)
                }
              >
                {d.label}
              </Badge>
            ))}
          </div>

          {/* Tag filters */}
          {allTags.slice(0, 12).map((tag) => (
            <Badge
              key={tag}
              variant={selectedTags.includes(tag) ? "default" : "outline"}
              className="cursor-pointer"
              onClick={() => toggleTag(tag)}
            >
              {tag.replace(/_/g, " ")}
            </Badge>
          ))}
        </div>

        {/* Active filters */}
        {(selectedCategory || selectedDifficulty || selectedTags.length > 0 || search) && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Active filters:</span>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs"
              onClick={() => {
                setSearch("");
                setSelectedCategory("");
                setSelectedDifficulty("");
                setSelectedTags([]);
              }}
            >
              Clear all <X className="h-3 w-3 ml-1" />
            </Button>
          </div>
        )}
      </div>

      {/* Results */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : templates.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <Dumbbell className="h-16 w-16 mx-auto mb-4 text-gray-300" />
          <h3 className="text-lg font-semibold text-gray-600">No templates found</h3>
          <p className="mt-1">Try adjusting your filters or search terms.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {templates.map((template) => (
            <Card
              key={template.id}
              className="cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => setSelectedTemplate(template)}
            >
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <CardTitle className="text-base">{template.name}</CardTitle>
                  {template.difficulty && (
                    <Badge
                      variant={DIFFICULTY_VARIANT[template.difficulty] || "outline"}
                      className="text-xs"
                    >
                      {template.difficulty.toLowerCase()}
                    </Badge>
                  )}
                </div>
                {template.description && (
                  <CardDescription className="line-clamp-2 text-xs">
                    {template.description}
                  </CardDescription>
                )}
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  {template.category && (
                    <Badge variant="secondary" className="text-xs">
                      {template.category.replace(/_/g, " ")}
                    </Badge>
                  )}
                  <span className="flex items-center gap-1">
                    <Dumbbell className="h-3 w-3" />
                    {exerciseCount(template)} exercises
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {template.schedule?.durationWeeks ?? "?"}w
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {workoutDays(template)}x/week
                  </span>
                </div>
                {template.tags && template.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {template.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded"
                      >
                        {tag.replace(/_/g, " ")}
                      </span>
                    ))}
                    {template.tags.length > 3 && (
                      <span className="text-xs text-muted-foreground">
                        +{template.tags.length - 3} more
                      </span>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      <Dialog open={!!selectedTemplate} onOpenChange={() => setSelectedTemplate(null)}>
        <DialogContent className="max-w-2xl">
          {selectedTemplate && (
            <>
              <DialogHeader onClose={() => setSelectedTemplate(null)}>
                <DialogTitle>{selectedTemplate.name}</DialogTitle>
                <DialogDescription>
                  {selectedTemplate.description}
                </DialogDescription>
              </DialogHeader>

              <div className="px-6 space-y-4">
                {/* Metadata */}
                <div className="flex flex-wrap gap-2">
                  {selectedTemplate.difficulty && (
                    <Badge variant={DIFFICULTY_VARIANT[selectedTemplate.difficulty] || "outline"}>
                      {selectedTemplate.difficulty.toLowerCase()}
                    </Badge>
                  )}
                  {selectedTemplate.category && (
                    <Badge variant="secondary">
                      {selectedTemplate.category.replace(/_/g, " ")}
                    </Badge>
                  )}
                  <Badge variant="outline">
                    {selectedTemplate.schedule?.durationWeeks ?? "?"} weeks
                  </Badge>
                  <Badge variant="outline">
                    {workoutDays(selectedTemplate)} days/week
                  </Badge>
                  <Badge variant="outline">
                    {exerciseCount(selectedTemplate)} exercises
                  </Badge>
                </div>

                {/* Tags */}
                {selectedTemplate.tags && selectedTemplate.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {selectedTemplate.tags.map((tag) => (
                      <span
                        key={tag}
                        className="text-xs bg-muted px-2 py-0.5 rounded-full"
                      >
                        {tag.replace(/_/g, " ")}
                      </span>
                    ))}
                  </div>
                )}

                {/* Schedule */}
                {selectedTemplate.schedule?.days && (
                  <div>
                    <h4 className="text-sm font-semibold mb-2 flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" /> Weekly Schedule
                    </h4>
                    <div className="space-y-1">
                      {selectedTemplate.schedule.days.map((day, i) => (
                        <div key={i} className="flex gap-3 text-sm">
                          <span className="font-medium w-12 text-muted-foreground">
                            {DAY_NAMES[day.dayOfWeek]}
                          </span>
                          <span>{day.workouts.join(" / ")}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Exercises */}
                <div>
                  <h4 className="text-sm font-semibold mb-2 flex items-center gap-1">
                    <Dumbbell className="h-3.5 w-3.5" /> Exercises
                  </h4>
                  <div className="space-y-1 max-h-60 overflow-y-auto">
                    {selectedTemplate.exercises?.map((ex, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between text-sm py-1.5 border-b last:border-0"
                      >
                        <span className="font-medium">{ex.name}</span>
                        <span className="text-muted-foreground">
                          {ex.sets}x{ex.reps}{" "}
                          {ex.restSeconds > 0 && `(${ex.restSeconds}s rest)`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setSelectedTemplate(null)}
                >
                  Close
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setSelectedTemplate(null);
                    setAssignTarget(selectedTemplate);
                  }}
                  disabled={copyMutation.isPending}
                >
                  <UserPlus className="h-4 w-4 mr-1" /> Assign to Client
                </Button>
                <Button
                  onClick={() => copyMutation.mutate(selectedTemplate.id)}
                  disabled={copyMutation.isPending}
                >
                  {copyMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-1" />
                  ) : (
                    <Copy className="h-4 w-4 mr-1" />
                  )}
                  Copy to My Programs
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Assign Dialog */}
      <Dialog open={!!assignTarget} onOpenChange={() => { setAssignTarget(null); setSelectedClientIds([]); }}>
        <DialogContent className="max-w-md">
          {assignTarget && (
            <>
              <DialogHeader onClose={() => { setAssignTarget(null); setSelectedClientIds([]); }}>
                <DialogTitle>Assign Template</DialogTitle>
                <DialogDescription>
                  Assign &quot;{assignTarget.name}&quot; to your clients. A copy will be
                  created for each selected client.
                </DialogDescription>
              </DialogHeader>

              <div className="px-6 space-y-3 max-h-60 overflow-y-auto">
                {(clients ?? []).length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No clients available. Add clients first.
                  </p>
                ) : (
                  (clients ?? []).map((client) => (
                    <label
                      key={client.id}
                      className="flex items-center gap-3 p-2 rounded-lg hover:bg-accent cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedClientIds.includes(client.id)}
                        onChange={() => {
                          setSelectedClientIds((prev) =>
                            prev.includes(client.id)
                              ? prev.filter((c) => c !== client.id)
                              : [...prev, client.id]
                          );
                        }}
                        className="h-4 w-4 rounded border-gray-300"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">
                          {client.profile?.name ?? "Unnamed Client"}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {client.email}
                        </p>
                      </div>
                    </label>
                  ))
                )}
              </div>

              <DialogFooter>
                <Button
                  variant="ghost"
                  onClick={() => { setAssignTarget(null); setSelectedClientIds([]); }}
                >
                  Cancel
                </Button>
                <Button
                  onClick={() =>
                    assignMutation.mutate({
                      id: assignTarget.id,
                      clientIds: selectedClientIds,
                    })
                  }
                  disabled={selectedClientIds.length === 0 || assignMutation.isPending}
                >
                  {assignMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-1" />
                  ) : (
                    <UserPlus className="h-4 w-4 mr-1" />
                  )}
                  Assign to {selectedClientIds.length} client(s)
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
