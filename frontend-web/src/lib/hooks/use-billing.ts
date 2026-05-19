"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api-client";

export interface SubscriptionData {
  id: string;
  stripeSubscriptionId: string;
  status: string;
  productId: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
  canceledAt: string | null;
  trialEnd: string | null;
  product?: {
    id: string;
    name: string;
    price: number;
    currency: string;
    interval: string | null;
  };
}

export interface PaymentRecord {
  id: string;
  stripePaymentId: string;
  amount: number;
  currency: string;
  status: string;
  description: string | null;
  createdAt: string;
}

export interface BillingProduct {
  id: string;
  name: string;
  description: string | null;
  price: number;
  currency: string;
  interval: string | null;
  type: string;
}

export function useSubscription() {
  return useQuery<{ subscriptions: SubscriptionData[]; recentPayments: PaymentRecord[] }>({
    queryKey: ["subscription"],
    queryFn: () => api.get("/api/payments/subscriptions"),
  });
}

export function useProducts() {
  return useQuery<BillingProduct[]>({
    queryKey: ["billingProducts"],
    queryFn: () => api.get("/api/payments/products"),
  });
}

export function useCheckout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params: { productId: string; successUrl?: string; cancelUrl?: string }) =>
      api.post<{ sessionUrl: string }>("/api/payments/checkout", params),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["subscription"] });
    },
  });
}

export function useBillingPortal() {
  return useMutation({
    mutationFn: (returnUrl?: string) =>
      api.post<{ portalUrl: string }>("/api/payments/portal", { returnUrl }),
  });
}
