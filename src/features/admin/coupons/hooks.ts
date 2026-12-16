"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { clientFetch, clientGet } from "@/lib/api/client";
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

/**
 * GET /admin/coupons/code-available (REQ13 6): is the typed code free? Asked 400ms after typing
 * stops, for a well-formed code only. `except` is the coupon being edited. Only a hint: the save
 * still refuses a taken code.
 */
export function useCodeAvailable(code: string, except: number | undefined, enabled: boolean) {
  const typed = useDebouncedValue(code.trim().toUpperCase(), 400);
  const query = useQuery({
    queryKey: ["admin", "coupon-code", typed, except ?? null],
    enabled: enabled && /^[A-Z0-9-]{3,40}$/.test(typed),
    staleTime: 30_000,
    queryFn: async () => {
      const response = await clientGet<ItemResponse<{ available: boolean }>>({
        bff: "/api/admin",
        path: "/coupons/code-available",
        query: except ? { code: typed, except } : { code: typed },
      });
      return response.data.available;
    },
  });
  // Only an answer for the code on screen now.
  return typed === code.trim().toUpperCase() ? query.data : undefined;
}
