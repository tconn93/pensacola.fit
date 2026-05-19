"use client";

import { useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useTemplate, useUpdateTemplate, type FieldDefinition } from "@/lib/hooks/use-assessments";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectItem } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import {
  ArrowLeft,
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  Save,
  Loader2,
  Eye,
  Edit3,
  GripVertical,
} from "lucide-react";

const FIELD_TYPES: { value: FieldDefinition["type"]; label: string }[] = [
  { value: "text", label: "Text (single line)" },
  { value: "textarea", label: "Text Area (multi-line)" },
  { value: "number", label: "Number" },
  { value: "multiple_choice", label: "Multiple Choice" },
  { value: "checkboxes", label: "Checkboxes" },
  { value: "scale", label: "Scale (1-10)" },
  { value: "measurement", label: "Measurement (w/ unit)" },
  { value: "photo", label: "Photo Upload" },
  { value: "date", label: "Date Picker" },
  { value: "email", label: "Email" },
  { value: "phone", label: "Phone Number" },
  { value: "yes_no", label: "Yes / No Toggle" },
];

function createField(type: FieldDefinition["type"], order: number): FieldDefinition {
  const id = `field_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const base: FieldDefinition = { id, type, label: "", required: false, order };

  if (type === "multiple_choice" || type === "checkboxes") {
    base.options = [];
  }
  if (type === "scale") {
    base.min = 1;
    base.max = 10;
  }
  if (type === "measurement") {
    base.unit = "kg";
  }
  if (type === "number") {
    base.min = 0;
  }

  return base;
}

export default function FormBuilderPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: template, isLoading } = useTemplate(id);
  const updateTemplate = useUpdateTemplate();
  const { addToast } = useToast();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [fields, setFields] = useState<FieldDefinition[]>([]);
  const [editingFieldId, setEditingFieldId] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [initialized, setInitialized] = useState(false);

  // Initialize from template data
  if (template && !initialized) {
    setName(template.name);
    setDescription(template.description ?? "");
    setFields(
      [...(template.fields ?? [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    );
    setInitialized(true);
  }

  const handleSave = async () => {
    if (!name.trim()) {
      addToast({ title: "Form name is required", variant: "destructive" });
      return;
    }
    try {
      await updateTemplate.mutateAsync({
        id,
        data: { name, description: description || undefined, fields },
      });
      addToast({ title: "Form saved", variant: "success" });
    } catch {
      addToast({ title: "Failed to save", variant: "destructive" });
    }
  };

  const addField = useCallback((type: FieldDefinition["type"]) => {
    setFields((prev) => {
      const maxOrder = prev.reduce((max, f) => Math.max(max, f.order ?? 0), 0);
      const field = createField(type, maxOrder + 1);
      return [...prev, field];
    });
    setEditingFieldId(null); // close the dropdown
  }, []);

  const removeField = useCallback((fieldId: string) => {
    setFields((prev) => prev.filter((f) => f.id !== fieldId));
    setEditingFieldId(null);
  }, []);

  const updateField = useCallback((fieldId: string, updates: Partial<FieldDefinition>) => {
    setFields((prev) =>
      prev.map((f) => (f.id === fieldId ? { ...f, ...updates } : f))
    );
  }, []);

  const moveField = useCallback((fieldId: string, direction: "up" | "down") => {
    setFields((prev) => {
      const sorted = [...prev].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      const idx = sorted.findIndex((f) => f.id === fieldId);
      if (idx === -1) return prev;
      if (direction === "up" && idx === 0) return prev;
      if (direction === "down" && idx === sorted.length - 1) return prev;

      const swapIdx = direction === "up" ? idx - 1 : idx + 1;
      const newFields = [...sorted];
      [newFields[idx], newFields[swapIdx]] = [newFields[swapIdx], newFields[idx]];

      // Re-assign order
      return newFields.map((f, i) => ({ ...f, order: i + 1 }));
    });
  }, []);

  const handleAddOption = useCallback((fieldId: string, option: string) => {
    if (!option.trim()) return;
    setFields((prev) =>
      prev.map((f) =>
        f.id === fieldId
          ? { ...f, options: [...(f.options ?? []), option.trim()] }
          : f
      )
    );
  }, []);

  const handleRemoveOption = useCallback((fieldId: string, optionIdx: number) => {
    setFields((prev) =>
      prev.map((f) =>
        f.id === fieldId
          ? { ...f, options: f.options?.filter((_, i) => i !== optionIdx) }
          : f
      )
    );
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!template) {
    return (
      <div className="text-center py-20">
        <p className="text-muted-foreground">Template not found.</p>
        <Link href="/dashboard/assessments" className="text-primary hover:underline mt-2 inline-block">
          Back to assessments
        </Link>
      </div>
    );
  }

  const sortedFields = [...fields].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/dashboard/assessments" className="text-muted-foreground hover:text-primary">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <h1 className="text-xl font-bold">Form Builder</h1>
            <p className="text-sm text-muted-foreground">
              {previewMode ? "Previewing client view" : "Editing fields"}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="gap-1"
            onClick={() => setPreviewMode(!previewMode)}
          >
            {previewMode ? (
              <><Edit3 className="h-4 w-4" /> Edit</>
            ) : (
              <><Eye className="h-4 w-4" /> Preview</>
            )}
          </Button>
          <Button
            size="sm"
            className="gap-1"
            onClick={handleSave}
            disabled={updateTemplate.isPending}
          >
            {updateTemplate.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Save
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Form Metadata + Fields */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardContent className="pt-6 space-y-3">
              <div>
                <label className="text-sm font-medium block mb-1">Form Name</label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Form name..."
                  disabled={previewMode}
                />
              </div>
              <div>
                <label className="text-sm font-medium block mb-1">Description</label>
                <Input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional description..."
                  disabled={previewMode}
                />
              </div>
            </CardContent>
          </Card>

          {/* Field List */}
          {sortedFields.map((field, idx) => (
            <Card key={field.id} className={previewMode ? "" : "relative"}>
              <CardContent className="pt-5">
                {previewMode ? (
                  /* Preview Mode */
                  <div className="space-y-2">
                    <label className="text-sm font-medium">
                      {field.label || `Untitled ${field.type}`}
                      {field.required && <span className="text-destructive ml-1">*</span>}
                    </label>
                    {renderPreviewField(field)}
                  </div>
                ) : (
                  /* Edit Mode */
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <div className="flex flex-col">
                        <button
                          onClick={() => moveField(field.id, "up")}
                          disabled={idx === 0}
                          className="text-muted-foreground hover:text-primary disabled:opacity-30"
                        >
                          <ChevronUp className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => moveField(field.id, "down")}
                          disabled={idx === sortedFields.length - 1}
                          className="text-muted-foreground hover:text-primary disabled:opacity-30"
                        >
                          <ChevronDown className="h-4 w-4" />
                        </button>
                      </div>
                      <GripVertical className="h-4 w-4 text-muted-foreground" />
                      <Badge variant="outline" className="text-xs">
                        {field.type}
                      </Badge>
                      <span className="text-sm font-medium flex-1">
                        {field.label || `Untitled field`}
                      </span>
                      <button
                        onClick={() =>
                          setEditingFieldId(editingFieldId === field.id ? null : field.id)
                        }
                        className="text-xs text-primary hover:underline"
                      >
                        {editingFieldId === field.id ? "Done" : "Edit"}
                      </button>
                      <button
                        onClick={() => removeField(field.id)}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    {/* Inline Editor */}
                    {editingFieldId === field.id && (
                      <div className="space-y-3 pl-10 border-l-2 border-primary/20">
                        <div>
                          <label className="text-xs font-medium block mb-1">Label</label>
                          <Input
                            value={field.label}
                            onChange={(e) => updateField(field.id, { label: e.target.value })}
                            placeholder="Field label..."
                            className="h-8 text-sm"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-medium block mb-1">Placeholder</label>
                          <Input
                            value={field.placeholder ?? ""}
                            onChange={(e) => updateField(field.id, { placeholder: e.target.value || undefined })}
                            placeholder="Placeholder text..."
                            className="h-8 text-sm"
                          />
                        </div>
                        <div className="flex items-center gap-3">
                          <label className="flex items-center gap-1.5 text-sm">
                            <input
                              type="checkbox"
                              checked={field.required ?? false}
                              onChange={(e) => updateField(field.id, { required: e.target.checked })}
                              className="rounded"
                            />
                            Required
                          </label>
                        </div>

                        {/* Type-specific options */}
                        {(field.type === "multiple_choice" || field.type === "checkboxes") && (
                          <div>
                            <label className="text-xs font-medium block mb-1">Options</label>
                            <div className="space-y-1 mb-2">
                              {(field.options ?? []).map((opt, optIdx) => (
                                <div key={optIdx} className="flex items-center gap-1">
                                  <span className="text-sm flex-1 truncate">{opt}</span>
                                  <button
                                    onClick={() => handleRemoveOption(field.id, optIdx)}
                                    className="text-muted-foreground hover:text-destructive"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                </div>
                              ))}
                            </div>
                            <div className="flex gap-1">
                              <Input
                                placeholder="Add option..."
                                className="h-7 text-sm"
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    handleAddOption(field.id, (e.target as HTMLInputElement).value);
                                    (e.target as HTMLInputElement).value = "";
                                  }
                                }}
                              />
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 text-xs"
                                onClick={(e) => {
                                  const input = (e.target as HTMLElement).previousElementSibling as HTMLInputElement;
                                  if (input) {
                                    handleAddOption(field.id, input.value);
                                    input.value = "";
                                  }
                                }}
                              >
                                Add
                              </Button>
                            </div>
                          </div>
                        )}

                        {field.type === "measurement" && (
                          <div>
                            <label className="text-xs font-medium block mb-1">Unit</label>
                            <Select
                              value={field.unit ?? "kg"}
                              onValueChange={(v) => updateField(field.id, { unit: v })}
                            >
                              <SelectItem value="kg">kg</SelectItem>
                              <SelectItem value="lbs">lbs</SelectItem>
                              <SelectItem value="cm">cm</SelectItem>
                              <SelectItem value="inches">inches</SelectItem>
                              <SelectItem value="bpm">bpm</SelectItem>
                              <SelectItem value="%">%</SelectItem>
                            </Select>
                          </div>
                        )}

                        {(field.type === "scale" || field.type === "number") && (
                          <div className="flex gap-3">
                            <div className="flex-1">
                              <label className="text-xs font-medium block mb-1">Min</label>
                              <Input
                                type="number"
                                value={field.min ?? ""}
                                onChange={(e) => updateField(field.id, { min: e.target.value ? Number(e.target.value) : undefined })}
                                className="h-8 text-sm"
                              />
                            </div>
                            <div className="flex-1">
                              <label className="text-xs font-medium block mb-1">Max</label>
                              <Input
                                type="number"
                                value={field.max ?? ""}
                                onChange={(e) => updateField(field.id, { max: e.target.value ? Number(e.target.value) : undefined })}
                                className="h-8 text-sm"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}

          {/* Add Field */}
          {!previewMode && (
            <Card className="border-dashed">
              <CardContent className="pt-5 pb-5">
                <div className="flex items-center gap-3">
                  <Plus className="h-5 w-5 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground flex-1">Add a field</span>
                  <Select value="" onValueChange={(v) => addField(v as FieldDefinition["type"])}>
                    {FIELD_TYPES.map((ft) => (
                      <SelectItem key={ft.value} value={ft.value}>
                        {ft.label}
                      </SelectItem>
                    ))}
                  </Select>
                </div>
              </CardContent>
            </Card>
          )}

          {sortedFields.length === 0 && !previewMode && (
            <div className="text-center py-10 text-muted-foreground">
              <p>No fields yet. Use the dropdown above to add your first field.</p>
            </div>
          )}
        </div>

        {/* Right: Field Summary */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Field Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-sm space-y-1">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total fields</span>
                  <span>{sortedFields.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Required</span>
                  <span>{sortedFields.filter((f) => f.required).length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Optional</span>
                  <span>{sortedFields.filter((f) => !f.required).length}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

// ── Preview Helpers ──
function renderPreviewField(field: FieldDefinition) {
  switch (field.type) {
    case "text":
    case "email":
    case "phone":
      return (
        <input
          type={field.type === "email" ? "email" : field.type === "phone" ? "tel" : "text"}
          placeholder={field.placeholder ?? ""}
          disabled
          className="w-full h-9 rounded-md border bg-muted/50 px-3 text-sm"
        />
      );
    case "textarea":
      return (
        <textarea
          placeholder={field.placeholder ?? ""}
          disabled
          className="w-full min-h-[80px] rounded-md border bg-muted/50 px-3 py-2 text-sm resize-none"
        />
      );
    case "number":
    case "measurement":
      return (
        <div className="flex items-center gap-2">
          <input
            type="number"
            placeholder={field.placeholder ?? ""}
            disabled
            className="w-full h-9 rounded-md border bg-muted/50 px-3 text-sm"
          />
          {field.unit && (
            <span className="text-sm text-muted-foreground whitespace-nowrap">
              {field.unit}
            </span>
          )}
        </div>
      );
    case "multiple_choice":
      return (
        <div className="space-y-1.5">
          {(field.options ?? []).map((opt, i) => (
            <label key={i} className="flex items-center gap-2 text-sm">
              <input type="radio" name={field.id} disabled className="opacity-50" />
              {opt}
            </label>
          ))}
          {(field.options ?? []).length === 0 && (
            <p className="text-xs text-muted-foreground">No options defined</p>
          )}
        </div>
      );
    case "checkboxes":
      return (
        <div className="space-y-1.5">
          {(field.options ?? []).map((opt, i) => (
            <label key={i} className="flex items-center gap-2 text-sm">
              <input type="checkbox" disabled className="opacity-50" />
              {opt}
            </label>
          ))}
          {(field.options ?? []).length === 0 && (
            <p className="text-xs text-muted-foreground">No options defined</p>
          )}
        </div>
      );
    case "scale":
      return (
        <div className="space-y-1">
          <input
            type="range"
            min={field.min ?? 1}
            max={field.max ?? 10}
            disabled
            className="w-full opacity-50"
          />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{field.min ?? 1}</span>
            <span>{field.max ?? 10}</span>
          </div>
        </div>
      );
    case "photo":
      return (
        <div className="h-24 rounded-md border-2 border-dashed bg-muted/50 flex items-center justify-center text-sm text-muted-foreground">
          Tap to upload photo
        </div>
      );
    case "date":
      return (
        <input
          type="date"
          disabled
          className="w-full h-9 rounded-md border bg-muted/50 px-3 text-sm"
        />
      );
    case "yes_no":
      return (
        <div className="flex items-center gap-3">
          <div className="h-6 w-11 rounded-full bg-muted border relative">
            <div className="absolute top-1 left-1 h-4 w-4 rounded-full bg-white border shadow-sm" />
          </div>
          <span className="text-sm text-muted-foreground">Toggle</span>
        </div>
      );
    default:
      return (
        <input
          type="text"
          disabled
          className="w-full h-9 rounded-md border bg-muted/50 px-3 text-sm"
        />
      );
  }
}
