"use client";

import { useMutation } from "@tanstack/react-query";
import { clientFetch } from "@/lib/api/client";
import type { ItemResponse } from "@/lib/api/types";
import type { AdminCategory, CategoryInput } from "./schemas";

/*
 * Category writes (SRS §6.6) through the admin BFF. The screens are Server Components, so callers
 * refresh or navigate after success; nothing is cached on the client.
 */

/** POST /admin/categories (new) or PATCH /admin/categories/{id} (edit, any subset of the fields). */
export function useSaveCategory(id: number | undefined) {
  return useMutation({
    mutationFn: async (input: CategoryInput) => {
      const response = await clientFetch<ItemResponse<AdminCategory>>({
        bff: "/api/admin",
        path: id ? `/categories/${id}` : "/categories",
        method: id ? "PATCH" : "POST",
        body: input,
      });
      return response.data;
    },
  });
}

/** DELETE /admin/categories/{id}: owner only, and only an empty one (else 409 IN_USE). */
export function useDeleteCategory(id: number) {
  return useMutation({
    mutationFn: () => clientFetch<void>({ bff: "/api/admin", path: `/categories/${id}`, method: "DELETE" }),
  });
}

/** PUT /admin/categories/sort: the ids of one level (top level, or one parent's children) in their new order. */
export function useSortCategories() {
  return useMutation({
    scope: { id: "sort-categories" }, // one after another, so the last order wins
    mutationFn: (ids: number[]) =>
      clientFetch<void>({ bff: "/api/admin", path: "/categories/sort", method: "PUT", body: { ids } }),
  });
}
