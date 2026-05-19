"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useTemplates,
  useCreateTemplate,
  useDeleteTemplate,
  type AssessmentTemplate,
} from "@/lib/hooks/use-assessments";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import {
  Plus,
  ClipboardList,
  Copy,
  Trash2,
  Loader2,
  ArrowRight,
  Users,
} from "lucide-react";

export default function AssessmentsPage() {
  const router = useRouter();
  const { data: templates, isLoading } = useTemplates();
  const createTemplate = useCreateTemplate();
  const deleteTemplate = useDeleteTemplate();
  const { addToast } = useToast();

  const [showNewForm, setShowNewForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");

  const handleCreateBlank = async () => {
    if (!newName.trim()) return;
    try {
      const template = await createTemplate.mutateAsync({
        name: newName,
        description: newDescription || undefined,
        fields: [],
      });
      setShowNewForm(false);
      setNewName("");
      setNewDescription("");
      router.push(`/dashboard/assessments/builder/${template.id}`);
    } catch {
      addToast({ title: "Failed to create template", variant: "destructive" });
    }
  };

  const handleDuplicateDefault = async (defaultTemplate: AssessmentTemplate) => {
    try {
      const template = await createTemplate.mutateAsync({
        name: `${defaultTemplate.name} (Copy)`,
        description: defaultTemplate.description ?? undefined,
        fields: defaultTemplate.fields,
      });
      router.push(`/dashboard/assessments/builder/${template.id}`);
    } catch {
      addToast({ title: "Failed to duplicate template", variant: "destructive" });
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this template?")) return;
    try {
      await deleteTemplate.mutateAsync(id);
      addToast({ title: "Template deleted", variant: "success" });
    } catch {
      addToast({ title: "Failed to delete", variant: "destructive" });
    }
  };

  const defaults = templates?.filter((t) => t.isDefault) ?? [];
  const custom = templates?.filter((t) => !t.isDefault) ?? [];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Assessment Forms</h1>
          <p className="text-muted-foreground mt-1">
            Create and manage intake questionnaires for your clients.
          </p>
        </div>
        <Button onClick={() => setShowNewForm(true)} className="gap-2">
          <Plus className="h-4 w-4" /> Create New Form
        </Button>
      </div>

      {/* Custom Templates */}
      {custom.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold mb-3">Your Templates</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {custom.map((template) => (
              <Card key={template.id}>
                <CardHeader>
                  <CardTitle className="text-base">{template.name}</CardTitle>
                  <CardDescription className="line-clamp-2">
                    {template.description || "No description"}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between text-sm text-muted-foreground mb-3">
                    <span className="flex items-center gap-1">
                      <ClipboardList className="h-3.5 w-3.5" />
                      {template.fields?.length ?? 0} fields
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" />
                      {template._count?.responses ?? 0} responses
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <Link href={`/dashboard/assessments/builder/${template.id}`} className="flex-1">
                      <Button variant="outline" size="sm" className="w-full gap-1">
                        Edit <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive"
                      onClick={() => handleDelete(template.id)}
                      disabled={deleteTemplate.isPending}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Default Templates */}
      <section>
        <h2 className="text-lg font-semibold mb-3">Default Templates</h2>
        <p className="text-sm text-muted-foreground mb-4">
          Built-in questionnaires. Duplicate to customize for your practice.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {defaults.map((template) => (
            <Card key={template.id} className="border-dashed">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <CardTitle className="text-base">{template.name}</CardTitle>
                  <Badge variant="secondary">Default</Badge>
                </div>
                <CardDescription className="line-clamp-2">
                  {template.description || "No description"}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-3">
                  <ClipboardList className="h-3.5 w-3.5" />
                  {template.fields?.length ?? 0} fields
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full gap-1"
                  onClick={() => handleDuplicateDefault(template)}
                  disabled={createTemplate.isPending}
                >
                  <Copy className="h-3.5 w-3.5" /> Duplicate & Customize
                </Button>
              </CardContent>
            </Card>
          ))}
          {defaults.length === 0 && (
            <p className="col-span-full text-muted-foreground text-sm py-4">
              No default templates available.
            </p>
          )}
        </div>
      </section>

      {/* New Form Dialog */}
      <Dialog open={showNewForm} onOpenChange={setShowNewForm}>
        <DialogContent>
          <DialogHeader onClose={() => setShowNewForm(false)}>
            <DialogTitle>Create New Form</DialogTitle>
            <DialogDescription>
              Start with a blank form and add fields in the builder.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 p-6 pt-0">
            <div>
              <label className="text-sm font-medium mb-1 block">Form Name</label>
              <Input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g., Client Intake Form"
                onKeyDown={(e) => e.key === "Enter" && handleCreateBlank()}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Description (optional)</label>
              <Input
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Brief description of this form..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowNewForm(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateBlank} disabled={!newName.trim() || createTemplate.isPending}>
              {createTemplate.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create & Edit"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
