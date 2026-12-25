"use client";

import { useMutation } from "@tanstack/react-query";
import { clientFetch } from "@/lib/api/client";
import type { ItemResponse } from "@/lib/api/types";
import type { AdminBrand, BrandInput } from "./schemas";

/*
 * Brand writes (SRS §6.6) through the admin BFF. The screens are Server Components, so callers
 * refresh or navigate after success; nothing is cached on the client.
 */

/** POST /admin/brands (new) or PATCH /admin/brands/{id} (edit, any subset of the fields). */
export function useSaveBrand(id: number | undefined) {
  return useMutation({
    mutationFn: async (input: BrandInput) => {
      const response = await clientFetch<ItemResponse<AdminBrand>>({
        bff: "/api/admin",
        path: id ? `/brands/${id}` : "/brands",
        method: id ? "PATCH" : "POST",
        body: input,
      });
      return response.data;
    },
  });
}

/** DELETE /admin/brands/{id}: owner only, and only a brand no product uses (else 409 IN_USE). */
export function useDeleteBrand(id: number) {
  return useMutation({
    mutationFn: () => clientFetch<void>({ bff: "/api/admin", path: `/brands/${id}`, method: "DELETE" }),
  });
}

/** PUT /admin/brands/sort: every brand id in the new order. */
export function useSortBrands() {
  return useMutation({
    scope: { id: "sort-brands" }, // one after another, so the last order wins
    mutationFn: (ids: number[]) => clientFetch<void>({ bff: "/api/admin", path: "/brands/sort", method: "PUT", body: { ids } }),
  });
}
