"use client";

import { useMutation } from "@tanstack/react-query";
import { clientFetch } from "@/lib/api/client";
import type { ItemResponse } from "@/lib/api/types";
import type { AdminDistrict, AdminDistrictInput, AdminGovernorate } from "./schemas";

/*
 * Locations writes (SRS §6.10) through the admin BFF. The screens are Server Components, so callers
 * refresh after success; nothing is cached on the client.
 */

const patchGovernorate = (id: number, body: { sort: number } | { delivery_enabled: boolean }) =>
  clientFetch<ItemResponse<AdminGovernorate>>({ bff: "/api/admin", path: `/governorates/${id}`, method: "PATCH", body });

/** Waits for every request, then fails if one did: the page is read again only when all have ended. */
async function allSent(requests: Promise<unknown>[]): Promise<void> {
  const failed = (await Promise.allSettled(requests)).find((result) => result.status === "rejected");
  if (failed) throw failed.reason;
}

/** PATCH /admin/governorates/{id}: the delivery switch. */
export function useGovernorateDelivery(id: number) {
  return useMutation({
    mutationFn: (enabled: boolean) =>
      patchGovernorate(id, { delivery_enabled: enabled }),
  });
}

/**
 * The governorates' order. The contract has no sort endpoint for them, only `sort` in PATCH, so each
 * governorate whose place changed gets its new position (1-based, like the server's values), sent together.
 */
export function useSortGovernorates() {
  return useMutation({
    scope: { id: "sort-governorates" }, // one after another, so the last order wins
    mutationFn: (changes: { id: number; sort: number }[]) => allSent(changes.map(({ id, sort }) => patchGovernorate(id, { sort }))),
  });
}

/** POST /admin/districts (new, with its governorate) or PATCH /admin/districts/{id}. */
export function useSaveDistrict(id: number | undefined) {
  return useMutation({
    mutationFn: async (input: AdminDistrictInput) => {
      const response = await clientFetch<ItemResponse<AdminDistrict>>({
        bff: "/api/admin",
        path: id ? `/districts/${id}` : "/districts",
        method: id ? "PATCH" : "POST",
        body: input,
      });
      return response.data;
    },
  });
}

/** DELETE /admin/districts/{id}: a used one is 409 IN_USE (hide it instead). */
export function useDeleteDistrict(id: number) {
  return useMutation({
    mutationFn: () => clientFetch<void>({ bff: "/api/admin", path: `/districts/${id}`, method: "DELETE" }),
  });
}

/** PUT /admin/districts/sort: one governorate's districts in their new order. */
export function useSortDistricts() {
  return useMutation({
    scope: { id: "sort-districts" }, // one after another, so the last order wins
    mutationFn: (ids: number[]) => clientFetch<void>({ bff: "/api/admin", path: "/districts/sort", method: "PUT", body: { ids } }),
  });
}

/** PATCH /admin/districts/{id} with is_visible only: the visibility switch in the list. */
export function useDistrictVisibility(id: number) {
  return useMutation({
    mutationFn: (visible: boolean) =>
      clientFetch<ItemResponse<AdminDistrict>>({ bff: "/api/admin", path: `/districts/${id}`, method: "PATCH", body: { is_visible: visible } }),
  });
}

/**
 * "Enable all": the delivery switch on for every disabled governorate. The contract has no bulk
 * call, so each one gets its own PATCH (there are 14 at most), sent together.
 */
export function useEnableAllGovernorates() {
  return useMutation({
    mutationFn: (ids: number[]) => allSent(ids.map((id) => patchGovernorate(id, { delivery_enabled: true }))),
  });
}

/** The governorate's delivery fee and time (REQ13 16): fee null = not set yet, "0.00" = free. */
export function useGovernorateFee(id: number) {
  return useMutation({
    mutationFn: async (input: { delivery_fee: string | null; delivery_days_min: number | null; delivery_days_max: number | null }) => {
      const response = await clientFetch<ItemResponse<AdminGovernorate>>({ bff: "/api/admin", path: `/governorates/${id}`, method: "PATCH", body: input });
      return response.data;
    },
  });
}

/** POST /admin/districts/{id}/merge: a typed text becomes this district; its orders get linked (REQ13 18). */
export function useMergeDistrict() {
  return useMutation({
    mutationFn: async ({ id, text }: { id: number; text: string }) => {
      const response = await clientFetch<ItemResponse<{ district: AdminDistrict; linked_orders: number }>>({
        bff: "/api/admin",
        path: `/districts/${id}/merge`,
        method: "POST",
        body: { text },
      });
      return response.data;
    },
  });
}

/** Hide a typed text from the list (POST), or bring it back (DELETE). Orders are not changed (REQ13 18). */
export function useIgnoreDistrict() {
  return useMutation({
    mutationFn: ({ governorate_id, text, undo }: { governorate_id: number; text: string; undo: boolean }) =>
      clientFetch<void>({ bff: "/api/admin", path: "/districts/custom/ignore", method: undo ? "DELETE" : "POST", body: { governorate_id, text } }),
  });
}
