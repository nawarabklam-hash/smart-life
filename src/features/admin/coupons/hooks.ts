"use client";

import { useMutation } from "@tanstack/react-query";
import { clientFetch } from "@/lib/api/client";
import type { ItemResponse } from "@/lib/api/types";
import type { Coupon, CouponInput } from "./schemas";

/*
 * Coupon writes (SRS §6.9) through the admin BFF. The screens are Server Components, so callers
 * refresh or navigate after success; nothing is cached on the client.
 */

/** POST /admin/coupons (new) or PATCH /admin/coupons/{id} (edit). */
export function useSaveCoupon(id: number | undefined) {
  return useMutation({
    // PATCH takes any subset of the fields (the backend checks each one it receives).
    mutationFn: async (input: Partial<CouponInput>) => {
      const response = await clientFetch<ItemResponse<Coupon>>({
        bff: "/api/admin",
        path: id ? `/coupons/${id}` : "/coupons",
        method: id ? "PATCH" : "POST",
        body: input,
      });
      return response.data;
    },
  });
}

/** DELETE /admin/coupons/{id}: only a coupon never used; a used one is 409 IN_USE (turn it off instead). */
export function useDeleteCoupon(id: number) {
  return useMutation({
    mutationFn: () => clientFetch<void>({ bff: "/api/admin", path: `/coupons/${id}`, method: "DELETE" }),
  });
}
