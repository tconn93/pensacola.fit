import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "./auth-context";
import { apiFetch } from "./api-client";

// ── Types ──

export type GroceryCategory =
  | "Produce"
  | "Proteins"
  | "Dairy & Eggs"
  | "Pantry"
  | "Frozen"
  | "Herbs & Spices";

export interface GroceryItem {
  name: string;
  category: GroceryCategory;
  quantity: string;
  unit: string;
  purchased: boolean;
  healthySwap?: string;
}

export interface GroceryList {
  id: string;
  userId: string;
  mealPlanId: string | null;
  name: string;
  items: GroceryItem[];
  weekStart: string;
  createdAt: string;
  updatedAt: string;
}

// ── Hooks ──

export function useGroceryLists() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["grocery", "lists"],
    queryFn: () => apiFetch<{ lists: GroceryList[] }>("/api/grocery/lists", token),
    enabled: !!token,
  });
}

export function useGroceryList(id: string) {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["grocery", "list", id],
    queryFn: () => apiFetch<{ list: GroceryList }>(`/api/grocery/lists/${id}`, token),
    enabled: !!token && !!id,
  });
}

export function useCurrentGroceryList() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ["grocery", "current"],
    queryFn: () => apiFetch<{ list: GroceryList }>("/api/grocery/current", token),
    enabled: !!token,
  });
}

export function useToggleGroceryItem() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      listId,
      itemIndex,
      purchased,
    }: {
      listId: string;
      itemIndex: number;
      purchased: boolean;
    }) =>
      apiFetch<{ list: GroceryList }>(`/api/grocery/lists/${listId}/items/${itemIndex}`, token, {
        method: "PATCH",
        body: JSON.stringify({ purchased }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["grocery"] });
    },
  });
}

export function useRegenerateGroceryList() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (mealPlanId?: string) =>
      apiFetch<{ list: GroceryList }>("/api/grocery/regenerate", token, {
        method: "POST",
        body: JSON.stringify({ mealPlanId }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["grocery"] });
    },
  });
}
