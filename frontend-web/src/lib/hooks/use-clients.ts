"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api-client";

export interface ClientData {
  id: string;
  email: string;
  profile: {
    name?: string;
    age?: number;
    weightKg?: number;
    heightCm?: number;
    goals?: string[];
    fitnessLevel?: string;
    preferences?: Record<string, unknown>;
  };
  tags: string[];
  isActive: boolean;
  createdAt: string;
  complianceRate?: number;
  status?: "active" | "pending" | "archived";
}

export function useClients() {
  return useQuery<ClientData[]>({
    queryKey: ["clients"],
    queryFn: () => api.get("/api/clients"),
  });
}

export function useClient(id: string) {
  return useQuery<ClientData>({
    queryKey: ["clients", id],
    queryFn: () => api.get(`/api/clients/${id}`),
    enabled: !!id,
  });
}

export function useAddClient() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { email: string; name?: string; tags?: string[] }) =>
      api.post("/api/clients", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["clients"] });
    },
  });
}

export function useUpdateClient() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: Partial<ClientData>;
    }) => api.put(`/api/clients/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["clients"] });
    },
  });
}

export function useUpdateClientTags() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      tags,
    }: {
      id: string;
      tags: string[];
    }) => api.put(`/api/clients/${id}/tags`, { tags }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["clients"] });
    },
  });
}

export interface InvitationData {
  id: string;
  token: string;
  inviteUrl: string;
  email: string | null;
  status: "pending" | "accepted" | "expired" | "revoked";
  expiresAt: string;
  message: string | null;
}

export function useCreateInvitation(coachId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { email?: string; message?: string; expiresInDays?: number }) =>
      api.post<InvitationData>(`/api/coaches/${coachId}/invitations`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invitations", coachId] });
    },
  });
}

export function useInvitations(coachId: string) {
  return useQuery<InvitationData[]>({
    queryKey: ["invitations", coachId],
    queryFn: () => api.get(`/api/coaches/${coachId}/invitations`),
    enabled: !!coachId,
  });
}

export function useRevokeInvitation(coachId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (invitationId: string) =>
      api.delete(`/api/coaches/${coachId}/invitations/${invitationId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invitations", coachId] });
    },
  });
}

// ── Check-In Cadence & Compliance ──

export interface CheckinComplianceEntry {
  clientId: string;
  clientName: string;
  lastCheckinDate: string | null;
  daysSinceLastCheckin: number | null;
  cadenceDays: number;
  isOverdue: boolean;
  reminderSent: boolean;
}

export function useCheckinCompliance(coachId: string) {
  return useQuery<CheckinComplianceEntry[]>({
    queryKey: ["checkin-compliance", coachId],
    queryFn: () => api.get(`/api/coaches/${coachId}/checkin-compliance`),
    enabled: !!coachId,
  });
}

export function useUpdateCheckinCadence(coachId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      clientId,
      checkinCadenceDays,
    }: {
      clientId: string;
      checkinCadenceDays: number;
    }) =>
      api.put(`/api/coaches/${coachId}/clients/${clientId}/checkin-cadence`, {
        checkinCadenceDays,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["checkin-compliance", coachId] });
      queryClient.invalidateQueries({ queryKey: ["clients"] });
    },
  });
}
