"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { clientFetch, clientGet } from "@/lib/api/client";
import type { ItemResponse } from "@/lib/api/types";
import { customerKeys } from "./keys";
import type { AdminCustomerDetail, AdminDistrict, ShopInput } from "./schemas";

/*
 * Customer writes (SRS §6.7, §4.3, §4.4) through the admin BFF. The screens are Server Components,
 * so callers refresh after success; nothing is cached on the client.
 */

/** POST /admin/customers/{id}/block with the reason (only the admins see it), or /unblock. */
export function useSetBlocked(id: number) {
  return useMutation({
    mutationFn: (input: { blocked: true; reason: string } | { blocked: false }) =>
      clientFetch<ItemResponse<AdminCustomerDetail>>({
        bff: "/api/admin",
        path: `/customers/${id}/${input.blocked ? "block" : "unblock"}`,
        method: "POST",
        body: input.blocked ? { reason: input.reason } : undefined,
      }),
  });
}

/**
 * POST /admin/traders/{id}/approve or /reject (with the reason) from the customers list (SRS §4.3).
 * `id` is the account's id. A trader no longer pending is 409 STATE_CONFLICT.
 */
export function useDecideTrader(id: number) {
  return useMutation({
    mutationFn: (input: { approve: true } | { approve: false; reason: string }) =>
      clientFetch<unknown>({
        bff: "/api/admin",
        path: `/traders/${id}/${input.approve ? "approve" : "reject"}`,
        method: "POST",
        body: input.approve ? undefined : { reason: input.reason },
      }),
  });
}

/** PUT /admin/customers/{id}/email: the owner fixes a wrong sign-up email. */
export function useChangeEmail(id: number) {
  return useMutation({
    mutationFn: (email: string) =>
      clientFetch<ItemResponse<AdminCustomerDetail>>({ bff: "/api/admin", path: `/customers/${id}/email`, method: "PUT", body: { email } }),
  });
}

/** POST /admin/customers/{id}/convert-to-trader: an approved trader at once, with the shop's details. */
export function useConvertToTrader(id: number) {
  return useMutation({
    mutationFn: (input: ShopInput) =>
      clientFetch<unknown>({ bff: "/api/admin", path: `/customers/${id}/convert-to-trader`, method: "POST", body: input }),
  });
}

/** GET /admin/districts?governorate_id=: the shop's district list, visible ones only. */
export function useDistricts(governorateId: number | undefined) {
  return useQuery({
    queryKey: customerKeys.districts(governorateId),
    enabled: governorateId !== undefined,
    queryFn: async () => {
      const response = await clientGet<{ data: AdminDistrict[] }>({
        bff: "/api/admin",
        path: "/districts",
        query: { governorate_id: governorateId },
      });
      return response.data.filter((district) => district.is_visible);
    },
  });
}
