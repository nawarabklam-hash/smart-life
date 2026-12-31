"use client";

import { useMutation } from "@tanstack/react-query";
import { clientFetch } from "@/lib/api/client";
import type { ItemResponse } from "@/lib/api/types";
import type { AdminReview, ReviewInput } from "./schemas";

/*
 * Review writes through the admin BFF. The screens are Server Components, so callers refresh or
 * navigate after success.
 */

/** POST /admin/testimonials (new) or PATCH /admin/testimonials/{id} (edit, any subset of the fields). */
export function useSaveReview(id: number | undefined) {
  return useMutation({
    mutationFn: async (input: ReviewInput) => {
      const response = await clientFetch<ItemResponse<AdminReview>>({
        bff: "/api/admin",
        path: id ? `/testimonials/${id}` : "/testimonials",
        method: id ? "PATCH" : "POST",
        body: input,
      });
      return response.data;
    },
  });
}

/** PATCH with is_active only: the list's on / off switch. */
export function useSetReviewActive(id: number) {
  return useMutation({
    mutationFn: (active: boolean) =>
      clientFetch<ItemResponse<AdminReview>>({ bff: "/api/admin", path: `/testimonials/${id}`, method: "PATCH", body: { is_active: active } }),
  });
}

/** DELETE /admin/testimonials/{id}. */
export function useDeleteReview(id: number) {
  return useMutation({
    mutationFn: () => clientFetch<void>({ bff: "/api/admin", path: `/testimonials/${id}`, method: "DELETE" }),
  });
}

/** PUT /admin/testimonials/sort: every review id in the new order. */
export function useSortReviews() {
  return useMutation({
    scope: { id: "sort-reviews" }, // one after another, so the last order wins
    mutationFn: (ids: number[]) => clientFetch<void>({ bff: "/api/admin", path: "/testimonials/sort", method: "PUT", body: { ids } }),
  });
}
