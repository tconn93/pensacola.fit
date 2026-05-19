"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { useClient, useUpdateClient, useUpdateClientTags } from "@/lib/hooks/use-clients";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { StatCard } from "@/components/dashboard/stat-card";
import { ProgramCard } from "@/components/dashboard/program-card";
import {
  ArrowLeft,
  Dumbbell,
  Apple,
  TrendingUp,
  MessageSquare,
  CalendarCheck,
  Plus,
  X,
  Save,
  Loader2,
} from "lucide-react";
import Link from "next/link";

export default function ClientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: client, isLoading } = useClient(id);
  const updateClient = useUpdateClient();
  const updateTags = useUpdateClientTags();
  const { addToast } = useToast();

  const [activeTab, setActiveTab] = useState("overview");
  const [editName, setEditName] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [newTag, setNewTag] = useState("");
  const [editingTags, setEditingTags] = useState(false);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!client) {
    return (
      <div className="text-center py-20">
        <p className="text-muted-foreground">Client not found.</p>
        <Link href="/dashboard/clients" className="text-primary hover:underline mt-2 inline-block">
          Back to clients
        </Link>
      </div>
    );
  }

  const name = client.profile?.name ?? "Unnamed Client";
  const tags = client.tags ?? [];

  const handleSaveName = async () => {
    await updateClient.mutateAsync({
      id: client.id,
      data: { profile: { ...client.profile, name: editName } },
    });
    setIsEditing(false);
    addToast({ title: "Name updated", variant: "success" });
  };

  const handleAddTag = async () => {
    if (!newTag || tags.includes(newTag)) return;
    await updateTags.mutateAsync({ id: client.id, tags: [...tags, newTag] });
    setNewTag("");
    addToast({ title: "Tag added", variant: "success" });
  };

  const handleRemoveTag = async (tag: string) => {
    await updateTags.mutateAsync({ id: client.id, tags: tags.filter((t) => t !== tag) });
  };

  return (
    <div className="space-y-6">
      {/* Back + Header */}
      <div>
        <Link href="/dashboard/clients" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary mb-3">
          <ArrowLeft className="h-4 w-4" /> Back to clients
        </Link>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <Avatar fallback={name} size="lg" />
            <div>
              {isEditing ? (
                <div className="flex items-center gap-2">
                  <Input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="text-xl font-bold h-10 w-60"
                    autoFocus
                  />
                  <Button size="sm" onClick={handleSaveName} disabled={updateClient.isPending}>
                    {updateClient.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setIsEditing(false)}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <h1
                  className="text-2xl font-bold cursor-pointer hover:text-primary"
                  onClick={() => { setEditName(name); setIsEditing(true); }}
                >
                  {name}
                </h1>
              )}
              <p className="text-sm text-muted-foreground">{client.email}</p>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant={client.status === "active" ? "success" : client.status === "pending" ? "warning" : "secondary"}>
                  {client.status ?? "active"}
                </Badge>
                <Badge variant="outline">
                  {client.profile?.fitnessLevel ?? "Beginner"}
                </Badge>
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <Link href={`/dashboard/messages?client=${client.id}`}>
              <Button variant="outline" size="sm" className="gap-2">
                <MessageSquare className="h-4 w-4" /> Message
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard title="Compliance" value={`${client.complianceRate ?? 0}%`} icon={TrendingUp} />
        <StatCard title="Workouts" value="24" icon={Dumbbell} />
        <StatCard title="Meal Plans" value="3" icon={Apple} />
        <StatCard title="Sessions" value="18" icon={CalendarCheck} />
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="programs">Programs</TabsTrigger>
          <TabsTrigger value="nutrition">Nutrition</TabsTrigger>
          <TabsTrigger value="progress">Progress</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Client Info */}
            <Card>
              <CardHeader>
                <CardTitle>Client Info</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Age</span>
                  <span className="font-medium">{client.profile?.age ?? "N/A"}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Weight</span>
                  <span className="font-medium">
                    {client.profile?.weightKg ? `${client.profile.weightKg} kg` : "N/A"}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Height</span>
                  <span className="font-medium">
                    {client.profile?.heightCm ? `${client.profile.heightCm} cm` : "N/A"}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Goals</span>
                  <span className="font-medium">
                    {Array.isArray(client.profile?.goals)
                      ? client.profile.goals.join(", ")
                      : "N/A"}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Joined</span>
                  <span className="font-medium">
                    {new Date(client.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Tags */}
            <Card>
              <CardHeader>
                <CardTitle>Tags</CardTitle>
                <CardDescription>Organize clients with custom tags</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex gap-2">
                  <Input
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    placeholder="Add a tag..."
                    onKeyDown={(e) => e.key === "Enter" && handleAddTag()}
                  />
                  <Button variant="outline" onClick={handleAddTag} disabled={updateTags.isPending}>
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {tags.map((tag) => (
                    <Badge key={tag} variant="secondary" className="gap-1">
                      {tag}
                      <button onClick={() => handleRemoveTag(tag)}>
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                  {tags.length === 0 && (
                    <p className="text-sm text-muted-foreground">No tags yet</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="programs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ProgramCard
              id="1"
              name="Upper Body Strength"
              type="workout"
              durationWeeks={12}
              clientName={name}
              lastUpdated="2 days ago"
            />
            <ProgramCard
              id="2"
              name="Hypertrophy Phase 1"
              type="workout"
              durationWeeks={8}
              clientName={name}
              lastUpdated="1 week ago"
              isTemplate
            />
            <div className="sm:col-span-2 text-center py-10">
              <Link href="/dashboard/ai-builder">
                <Button variant="outline" className="gap-2">
                  <Plus className="h-4 w-4" /> Create New Program with AI
                </Button>
              </Link>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="nutrition">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ProgramCard
              id="n1"
              name="2000 Calorie Meal Plan"
              type="nutrition"
              clientName={name}
              lastUpdated="3 days ago"
            />
            <ProgramCard
              id="n2"
              name="High Protein Template"
              type="nutrition"
              clientName={name}
              lastUpdated="2 weeks ago"
              isTemplate
            />
          </div>
        </TabsContent>

        <TabsContent value="progress">
          <div className="text-center py-10 text-muted-foreground">
            <TrendingUp className="h-16 w-16 mx-auto mb-4 text-gray-300" />
            <h3 className="text-lg font-semibold text-gray-600">Progress Tracking</h3>
            <p className="mt-1">
              Weight, measurements, photos, and compliance graphs will appear here.
            </p>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
