"use client";

import { useMutation } from "@tanstack/react-query";
import { clientFetch } from "@/lib/api/client";
import type { ItemResponse } from "@/lib/api/types";
import type { AdminBanner, BannerInput } from "./schemas";

/*
 * Banner writes (SRS §6.11) through the admin BFF. The screens are Server Components, so callers
 * refresh or navigate after success.
 */

/** POST /admin/banners (new) or PATCH /admin/banners/{id} (edit, any subset of the fields). */
export function useSaveBanner(id: number | undefined) {
  return useMutation({
    mutationFn: async (input: BannerInput) => {
      const response = await clientFetch<ItemResponse<AdminBanner>>({
        bff: "/api/admin",
        path: id ? `/banners/${id}` : "/banners",
        method: id ? "PATCH" : "POST",
        body: input,
      });
      return response.data;
    },
  });
}

/** PATCH /admin/banners/{id} with is_active only: the list's on / off switch. */
export function useSetBannerActive(id: number) {
  return useMutation({
    mutationFn: (active: boolean) =>
      clientFetch<ItemResponse<AdminBanner>>({ bff: "/api/admin", path: `/banners/${id}`, method: "PATCH", body: { is_active: active } }),
  });
}

/** DELETE /admin/banners/{id}. */
export function useDeleteBanner(id: number) {
  return useMutation({
    mutationFn: () => clientFetch<void>({ bff: "/api/admin", path: `/banners/${id}`, method: "DELETE" }),
  });
}

/** PUT /admin/banners/sort: every banner id in the new order. */
export function useSortBanners() {
  return useMutation({
    scope: { id: "sort-banners" }, // one after another, so the last order wins
    mutationFn: (ids: number[]) => clientFetch<void>({ bff: "/api/admin", path: "/banners/sort", method: "PUT", body: { ids } }),
  });
}
