"use client";

import { useMutation } from "@tanstack/react-query";
import { clientFetch } from "@/lib/api/client";
import type { ItemResponse } from "@/lib/api/types";
import type { AdminBrand, AdminProductDetail, ProductInput } from "./schemas";

/*
 * Product writes (SRS §6.5) through the admin BFF. The screens are Server Components, so callers
 * refresh or navigate after success; nothing is cached on the client.
 */

/** POST /admin/products (new, starts hidden) or PATCH /admin/products/{id} (edit, any subset). */
export function useSaveProduct(id: number | undefined) {
  return useMutation({
    mutationFn: async (input: ProductInput) => {
      const response = await clientFetch<ItemResponse<AdminProductDetail>>({
        bff: "/api/admin",
        path: id ? `/products/${id}` : "/products",
        method: id ? "PATCH" : "POST",
        body: input,
      });
      return response.data;
    },
  });
}

/** PATCH /admin/products/{id}/visibility. Shown but incomplete stays out of the store (missing_requirements). */
export function useSetProductVisibility(id: number) {
  return useMutation({
    mutationFn: (isVisible: boolean) =>
      clientFetch<ItemResponse<AdminProductDetail>>({
        bff: "/api/admin",
        path: `/products/${id}/visibility`,
        method: "PATCH",
        body: { is_visible: isVisible },
      }),
  });
}

/** PATCH /admin/variants/{id}/availability: from the list, for a product with one variant. */
export function useSetVariantAvailability(variantId: number) {
  return useMutation({
    mutationFn: (isAvailable: boolean) =>
      clientFetch<unknown>({
        bff: "/api/admin",
        path: `/variants/${variantId}/availability`,
        method: "PATCH",
        body: { is_available: isAvailable },
      }),
  });
}

/** POST /admin/products/{id}/duplicate: a hidden copy with "(نسخة)" in the name. */
export function useDuplicateProduct(id: number) {
  return useMutation({
    mutationFn: async () => {
      const response = await clientFetch<ItemResponse<AdminProductDetail>>({
        bff: "/api/admin",
        path: `/products/${id}/duplicate`,
        method: "POST",
      });
      return response.data;
    },
  });
}

/** DELETE /admin/products/{id}: owner only, and only a product no order has (else 409 IN_USE). */
export function useDeleteProduct(id: number) {
  return useMutation({
    mutationFn: () => clientFetch<void>({ bff: "/api/admin", path: `/products/${id}`, method: "DELETE" }),
  });
}

/** POST /admin/brands with the names only: the "new brand" shortcut of the product form. */
export function useQuickBrand() {
  return useMutation({
    mutationFn: async (input: { name_ar: string; name_en: string | null }) => {
      const response = await clientFetch<ItemResponse<AdminBrand>>({ bff: "/api/admin", path: "/brands", method: "POST", body: input });
      return response.data;
    },
  });
}
