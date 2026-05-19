"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { useClient, useUpdateClient, useUpdateClientTags, useCheckinCompliance, useUpdateCheckinCadence } from "@/lib/hooks/use-clients";
import { useCoachProfile } from "@/lib/hooks/use-coach";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectItem } from "@/components/ui/select";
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
  Clock,
  AlertTriangle,
  Download,
  FileText,
  FileSpreadsheet,
  ClipboardList,
  CheckCircle,
  Send,
} from "lucide-react";
import Link from "next/link";
import { DropdownMenu, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuLabel } from "@/components/ui/dropdown";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { useClientResponses, useTemplates, useAssignTemplate } from "@/lib/hooks/use-assessments";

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

  // Export state
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [exportType, setExportType] = useState<"progress" | "workouts" | "nutrition" | "report" | null>(null);
  const [exportFromDate, setExportFromDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 90);
    return d.toISOString().slice(0, 10);
  });
  const [exportToDate, setExportToDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [exportWeekStart, setExportWeekStart] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return d.toISOString().slice(0, 10);
  });

  const apiBase = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

  const handleExportSelect = (type: "progress" | "workouts" | "nutrition" | "report") => {
    setExportType(type);
    setExportDialogOpen(true);
  };

  const handleExportDownload = () => {
    if (!exportType || !client) return;

    const token = localStorage.getItem("token");
    let url = "";

    if (exportType === "report") {
      url = `${apiBase}/api/export/report/pdf?userId=${client.id}&weekStart=${exportWeekStart}`;
    } else {
      const endpoint = exportType === "progress" ? "progress" : exportType === "workouts" ? "workouts" : "nutrition";
      url = `${apiBase}/api/export/${endpoint}/csv?userId=${client.id}&from=${exportFromDate}&to=${exportToDate}`;
    }

    // Use fetch to download with auth header
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => {
        if (!res.ok) throw new Error("Export failed");
        return res.blob();
      })
      .then((blob) => {
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = blobUrl;
        const ext = exportType === "report" ? "pdf" : "csv";
        const label = exportType === "progress" ? "progress-data" : exportType === "workouts" ? "workout-data" : exportType === "nutrition" ? "nutrition-data" : "weekly-report";
        a.download = `${label}.${ext}`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(blobUrl);
        setExportDialogOpen(false);
        addToast({ title: "Export downloaded", variant: "success" });
      })
      .catch(() => {
        addToast({ title: "Export failed", variant: "destructive" });
      });
  };

  // Check-in cadence & compliance
  const { data: coachProfile } = useCoachProfile();
  const coachId = coachProfile?.id;
  const { data: complianceData } = useCheckinCompliance(coachId ?? "");
  const updateCadence = useUpdateCheckinCadence(coachId ?? "");

  const clientCompliance = complianceData?.find((c) => c.clientId === id);

  const cadenceOptions = [
    { value: "1", label: "Daily" },
    { value: "3", label: "Every 3 days" },
    { value: "7", label: "Weekly" },
    { value: "14", label: "Every 2 weeks" },
  ];

  const handleCadenceChange = async (value: string) => {
    await updateCadence.mutateAsync({
      clientId: id,
      checkinCadenceDays: parseInt(value),
    });
    addToast({ title: "Check-in cadence updated", variant: "success" });
  };

  // Assessments
  const { data: responses } = useClientResponses(id);
  const { data: templates } = useTemplates();
  const assignTemplate = useAssignTemplate();
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState("");

  const handleAssignTemplate = async () => {
    if (!selectedTemplateId) return;
    try {
      await assignTemplate.mutateAsync({
        templateId: selectedTemplateId,
        clientIds: [id],
      });
      setAssignDialogOpen(false);
      setSelectedTemplateId("");
      addToast({ title: "Assessment assigned", variant: "success" });
    } catch {
      addToast({ title: "Failed to assign", variant: "destructive" });
    }
  };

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
            <DropdownMenu
              trigger={
                <Button variant="outline" size="sm" className="gap-2">
                  <Download className="h-4 w-4" /> Export
                </Button>
              }
              align="right"
            >
              <DropdownMenuLabel>CSV Exports</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => handleExportSelect("progress")}>
                <FileSpreadsheet className="h-4 w-4 mr-2" /> Export Progress (CSV)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleExportSelect("workouts")}>
                <FileSpreadsheet className="h-4 w-4 mr-2" /> Export Workouts (CSV)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleExportSelect("nutrition")}>
                <FileSpreadsheet className="h-4 w-4 mr-2" /> Export Nutrition (CSV)
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuLabel>PDF Report</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => handleExportSelect("report")}>
                <FileText className="h-4 w-4 mr-2" /> Export Weekly Report (PDF)
              </DropdownMenuItem>
            </DropdownMenu>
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
          <TabsTrigger value="assessments">Assessments</TabsTrigger>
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

            {/* Check-In Status */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CalendarCheck className="h-5 w-5" />
                  Check-In Status
                </CardTitle>
                <CardDescription>
                  Cadence, last check-in, and overdue alerts
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Cadence dropdown */}
                <div className="space-y-1.5">
                  <label className="text-sm text-muted-foreground">
                    Check-In Cadence
                  </label>
                  <Select
                    value={
                      clientCompliance?.cadenceDays?.toString() ?? "7"
                    }
                    onValueChange={handleCadenceChange}
                    disabled={updateCadence.isPending}
                  >
                    {cadenceOptions.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </Select>
                </div>

                {/* Last check-in date */}
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Last Check-In</span>
                  <span className="font-medium">
                    {clientCompliance?.lastCheckinDate
                      ? new Date(
                          clientCompliance.lastCheckinDate
                        ).toLocaleDateString()
                      : "Never"}
                  </span>
                </div>

                {/* Days since last */}
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">
                    Days Since Last
                  </span>
                  <span className="font-medium">
                    {clientCompliance?.daysSinceLastCheckin !== null &&
                    clientCompliance?.daysSinceLastCheckin !== undefined
                      ? clientCompliance.daysSinceLastCheckin
                      : "--"}
                  </span>
                </div>

                {/* Overdue badge */}
                {clientCompliance?.isOverdue && (
                  <div className="flex items-center gap-2 rounded-md bg-red-50 border border-red-200 px-3 py-2">
                    <AlertTriangle className="h-4 w-4 text-red-500" />
                    <span className="text-sm font-medium text-red-700">
                      Overdue —{" "}
                      {clientCompliance.daysSinceLastCheckin
                        ? `${clientCompliance.daysSinceLastCheckin - (clientCompliance.cadenceDays || 7)} day(s) past cadence`
                        : "No check-in submitted"}
                    </span>
                  </div>
                )}

                {/* Reminder sent indicator */}
                {clientCompliance?.reminderSent && (
                  <div className="flex items-center gap-2 rounded-md bg-blue-50 border border-blue-200 px-3 py-2">
                    <Clock className="h-4 w-4 text-blue-500" />
                    <span className="text-sm text-blue-700">
                      Reminder sent today
                    </span>
                  </div>
                )}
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

        <TabsContent value="assessments" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold">Assessment Responses</h3>
            <Button
              variant="outline"
              size="sm"
              className="gap-1"
              onClick={() => setAssignDialogOpen(true)}
            >
              <Send className="h-4 w-4" /> Assign Assessment
            </Button>
          </div>

          {responses && responses.length > 0 ? (
            <div className="space-y-3">
              {responses.map((response) => (
                <Card key={response.id}>
                  <CardContent className="pt-4">
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <ClipboardList className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium text-sm">
                            {response.template?.name ?? "Assessment"}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Submitted: {new Date(response.submittedAt).toLocaleDateString()}
                        </p>
                        {response.reviewedAt && (
                          <p className="text-xs text-muted-foreground">
                            Reviewed: {new Date(response.reviewedAt).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                      <Badge variant={response.reviewedAt ? "success" : "warning"}>
                        {response.reviewedAt ? (
                          <span className="flex items-center gap-1">
                            <CheckCircle className="h-3 w-3" /> Reviewed
                          </span>
                        ) : (
                          "Submitted"
                        )}
                      </Badge>
                    </div>
                    {response.coachNotes && (
                      <p className="text-sm text-muted-foreground mt-2 border-t pt-2">
                        <span className="font-medium">Notes:</span> {response.coachNotes}
                      </p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-10 text-muted-foreground">
              <ClipboardList className="h-12 w-12 mx-auto mb-3 text-gray-300" />
              <p className="text-sm">No assessments submitted yet.</p>
              <p className="text-xs mt-1">Assign a form to get started.</p>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Assign Assessment Dialog */}
      <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
        <DialogContent>
          <DialogHeader onClose={() => setAssignDialogOpen(false)}>
            <DialogTitle>Assign Assessment</DialogTitle>
            <DialogDescription>
              Select a form to send to this client.
            </DialogDescription>
          </DialogHeader>
          <div className="p-6 pt-0 space-y-3">
            <div>
              <label className="text-sm font-medium block mb-1">Template</label>
              <Select
                value={selectedTemplateId}
                onValueChange={setSelectedTemplateId}
                placeholder="Select a form..."
              >
                {(templates ?? []).map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name} {t.isDefault ? "(Default)" : ""}
                  </SelectItem>
                ))}
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleAssignTemplate}
              disabled={!selectedTemplateId || assignTemplate.isPending}
            >
              {assignTemplate.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Send"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Export Dialog */}
      <Dialog open={exportDialogOpen} onOpenChange={setExportDialogOpen}>
        <DialogContent>
          <DialogHeader
            onClose={() => setExportDialogOpen(false)}
          >
            <DialogTitle>
              Export {exportType === "progress" ? "Progress" : exportType === "workouts" ? "Workouts" : exportType === "nutrition" ? "Nutrition" : "Weekly Report"}
            </DialogTitle>
            <DialogDescription>
              {exportType === "report"
                ? "Select the week start date for the report."
                : "Select a date range for the export."}
            </DialogDescription>
          </DialogHeader>
          <div className="px-6 py-4 space-y-4">
            {exportType === "report" ? (
              <div className="space-y-2">
                <label className="text-sm font-medium">Week Start (Monday)</label>
                <Input
                  type="date"
                  value={exportWeekStart}
                  onChange={(e) => setExportWeekStart(e.target.value)}
                />
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  <label className="text-sm font-medium">From</label>
                  <Input
                    type="date"
                    value={exportFromDate}
                    onChange={(e) => setExportFromDate(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">To</label>
                  <Input
                    type="date"
                    value={exportToDate}
                    onChange={(e) => setExportToDate(e.target.value)}
                  />
                </div>
              </>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setExportDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleExportDownload}>
              <Download className="h-4 w-4 mr-2" /> Download
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
