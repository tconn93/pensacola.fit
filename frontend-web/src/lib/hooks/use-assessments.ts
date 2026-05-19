"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api-client";

// ── Types ──
export interface FieldDefinition {
  id: string;
  type: "text" | "textarea" | "number" | "multiple_choice" | "checkboxes" | "scale" | "measurement" | "photo" | "date" | "email" | "phone" | "yes_no";
  label: string;
  required?: boolean;
  placeholder?: string;
  options?: string[];
  min?: number;
  max?: number;
  unit?: string;
  order: number;
}

export interface AssessmentTemplate {
  id: string;
  coachId: string | null;
  name: string;
  description: string | null;
  fields: FieldDefinition[];
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
  _count?: { responses: number };
}

export interface AssessmentResponse {
  id: string;
  templateId: string;
  clientId: string;
  coachId: string;
  responses: Record<string, unknown>;
  submittedAt: string;
  reviewedAt: string | null;
  coachNotes: string | null;
  template?: { name: string; fields: FieldDefinition[] };
}

// ── Templates ──
export function useTemplates() {
  return useQuery<AssessmentTemplate[]>({
    queryKey: ["assessments", "templates"],
    queryFn: () => api.get("/api/assessments/templates"),
  });
}

export function useTemplate(id: string) {
  return useQuery<AssessmentTemplate>({
    queryKey: ["assessments", "templates", id],
    queryFn: () => api.get(`/api/assessments/templates/${id}`),
    enabled: !!id,
  });
}

export function useCreateTemplate() {
  const queryClient = useQueryClient();
  return useMutation<AssessmentTemplate, Error, { name: string; description?: string; fields: FieldDefinition[] }>({
    mutationFn: (data) =>
      api.post("/api/assessments/templates", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assessments", "templates"] });
    },
  });
}

export function useUpdateTemplate() {
  const queryClient = useQueryClient();
  return useMutation<AssessmentTemplate, Error, { id: string; data: { name?: string; description?: string; fields?: FieldDefinition[] } }>({
    mutationFn: ({ id, data }) =>
      api.put(`/api/assessments/templates/${id}`, data),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["assessments", "templates"] });
      queryClient.invalidateQueries({ queryKey: ["assessments", "templates", variables.id] });
    },
  });
}

export function useDeleteTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/api/assessments/templates/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assessments", "templates"] });
    },
  });
}

// ── Responses ──
export function useClientResponses(clientId: string) {
  return useQuery<AssessmentResponse[]>({
    queryKey: ["assessments", "responses", "client", clientId],
    queryFn: () => api.get(`/api/assessments/responses/client/${clientId}`),
    enabled: !!clientId,
  });
}

export function useResponse(id: string) {
  return useQuery<AssessmentResponse>({
    queryKey: ["assessments", "responses", id],
    queryFn: () => api.get(`/api/assessments/responses/${id}`),
    enabled: !!id,
  });
}

export function useSubmitResponse() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ templateId, data }: { templateId: string; data: { responses: Record<string, unknown> } }) =>
      api.post(`/api/assessments/templates/${templateId}/submit`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assessments", "responses"] });
    },
  });
}

export function useReviewResponse() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: { coachNotes?: string } }) =>
      api.post(`/api/assessments/responses/${id}/review`, data),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["assessments", "responses"] });
      queryClient.invalidateQueries({ queryKey: ["assessments", "responses", variables.id] });
    },
  });
}

// ── Assign ──
export function useAssignTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ templateId, clientIds }: { templateId: string; clientIds: string[] }) =>
      api.post(`/api/assessments/templates/${templateId}/assign`, { clientIds }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assessments"] });
    },
  });
}
