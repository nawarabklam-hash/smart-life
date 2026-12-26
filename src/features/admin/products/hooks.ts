"use client";

import { useMutation } from "@tanstack/react-query";
import { clientFetch, clientUpload } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import type { ItemResponse } from "@/lib/api/types";
import type { AdminBrand, AdminProductDetail, AdminProductImage, ProductInput } from "./schemas";
import type { VariantUpdate } from "./variants";

type AdminOptionValue = components["schemas"]["AdminOptionValue"];
type AdminOptionType = components["schemas"]["AdminOptionType"];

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

/**
 * PUT /admin/products/{id}/options: up to two types with their values; the server makes the variants.
 * Changing the types themselves needs `confirm: true`, else 409 CONFIRMATION_REQUIRED with
 * `details.variants_to_archive` for the confirm dialog.
 */
export function useSetProductOptions(id: number) {
  return useMutation({
    mutationFn: (input: { option_types: { option_type_id: number; value_ids: number[] }[]; confirm?: boolean }) =>
      clientFetch<ItemResponse<AdminProductDetail>>({ bff: "/api/admin", path: `/products/${id}/options`, method: "PUT", body: input }),
  });
}

/**
 * PUT /admin/products/{id}/variants: only what changed per variant. Prices need prices.manage (else
 * 403). `id` comes with the call: a new product is known only once it is created.
 */
export function useSaveVariantsOf() {
  return useMutation({
    mutationFn: ({ id, variants }: { id: number; variants: VariantUpdate[] }) =>
      clientFetch<ItemResponse<AdminProductDetail>>({ bff: "/api/admin", path: `/products/${id}/variants`, method: "PUT", body: { variants } }),
  });
}

/** POST /admin/option-types/{id}/values from the product form (the contract allows it there). */
export function useAddOptionValue(typeId: number) {
  return useMutation({
    mutationFn: async (input: { name_ar: string; color_hex?: string }) => {
      const response = await clientFetch<ItemResponse<AdminOptionValue>>({
        bff: "/api/admin",
        path: `/option-types/${typeId}/values`,
        method: "POST",
        body: input,
      });
      return response.data;
    },
  });
}

/** POST /admin/option-types from the product's options: a new type, its values added after. */
export function useQuickOptionType() {
  return useMutation({
    mutationFn: async (input: { name_ar: string; name_en: string | null; display: "swatch" | "button" }) => {
      const response = await clientFetch<ItemResponse<AdminOptionType>>({ bff: "/api/admin", path: "/option-types", method: "POST", body: input });
      return response.data;
    },
  });
}

/* ───────────── Images ───────────── */

const imagesBody = (files: File[], valueIds: number[] = []) => {
  const body = new FormData();
  for (const file of files) body.append("images[]", file);
  for (const id of valueIds) body.append("option_value_ids[]", String(id));
  return body;
};

/**
 * POST /admin/products/{id}/images with progress. `id` comes with the call: on the new product page
 * the product only exists once it is created. The server turns them into WebP in its queue, so an
 * image may come back with `processing: true` and no picture yet.
 */
export function useUploadProductImages() {
  return useMutation({
    mutationFn: async ({ id, files, valueIds, onProgress }: { id: number; files: File[]; valueIds?: number[]; onProgress?: (fraction: number) => void }) => {
      const response = await clientUpload<{ data: AdminProductImage[] }>({
        bff: "/api/admin",
        path: `/products/${id}/images`,
        body: imagesBody(files, valueIds),
        onProgress: onProgress ?? (() => undefined),
      });
      return response.data;
    },
  });
}

/** PUT /admin/products/{id}/images/sort: the ids in their new order; the first is the cover. */
export function useSortProductImages(id: number) {
  return useMutation({
    scope: { id: `sort-product-images-${id}` }, // one after another, so the last order wins
    mutationFn: (ids: number[]) => clientFetch<void>({ bff: "/api/admin", path: `/products/${id}/images/sort`, method: "PUT", body: { ids } }),
  });
}

/** PATCH /admin/products/{id}/images/{imageId}: one value per option, [] for a general picture (REQ15). */
export function useSetImageOptions(id: number) {
  return useMutation({
    mutationFn: ({ imageId, valueIds }: { imageId: number; valueIds: number[] }) =>
      clientFetch<{ data: AdminProductImage }>({
        bff: "/api/admin",
        path: `/products/${id}/images/${imageId}`,
        method: "PATCH",
        body: { option_value_ids: valueIds },
      }),
  });
}

/** DELETE /admin/products/{id}/images/{imageId}. */
export function useDeleteProductImage(id: number) {
  return useMutation({
    mutationFn: (imageId: number) => clientFetch<void>({ bff: "/api/admin", path: `/products/${id}/images/${imageId}`, method: "DELETE" }),
  });
}

/** What a bulk action sends (REQ11): up to 100 product ids at once. */
export type BulkProductAction =
  | { kind: "show" | "hide"; ids: number[] }
  | { kind: "move"; ids: number[]; categoryId: number }
  | { kind: "delete"; ids: number[] };

/** The bulk answers: how many changed, or what was deleted and what stayed because orders have it. */
export type BulkProductResult = { changed: number } | { deleted: number[]; in_use: number[] };

/**
 * PATCH /admin/products/visibility, PATCH /admin/products/category, DELETE /admin/products (owner,
 * catalog.delete). Each product is checked and logged like the one-product actions; a product in an
 * order is not deleted and comes back in in_use (a 200, not an error).
 */
export function useBulkProducts() {
  return useMutation({
    mutationFn: async (action: BulkProductAction): Promise<BulkProductResult> => {
      const request =
        action.kind === "delete"
          ? { path: "/products", method: "DELETE" as const, body: { ids: action.ids } }
          : action.kind === "move"
            ? { path: "/products/category", method: "PATCH" as const, body: { ids: action.ids, category_id: action.categoryId } }
            : { path: "/products/visibility", method: "PATCH" as const, body: { ids: action.ids, is_visible: action.kind === "show" } };
      const response = await clientFetch<{ data: BulkProductResult }>({ bff: "/api/admin", ...request });
      return response.data;
    },
  });
}
