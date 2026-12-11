"use client";

import { useMutation } from "@tanstack/react-query";
import { clientFetch } from "@/lib/api/client";
import type { ItemResponse } from "@/lib/api/types";
import type { AdminOptionType, AdminOptionValue, OptionTypeInput, OptionValueInput } from "./schemas";

/*
 * Option type and value writes (SRS §6.6) through the admin BFF. The screens are Server Components,
 * so callers refresh or navigate after success; nothing is cached on the client.
 */

/** POST /admin/option-types (new) or PATCH /admin/option-types/{id} (edit, any subset of the fields). */
export function useSaveOptionType(id: number | undefined) {
  return useMutation({
    mutationFn: async (input: OptionTypeInput) => {
      const response = await clientFetch<ItemResponse<AdminOptionType>>({
        bff: "/api/admin",
        path: id ? `/option-types/${id}` : "/option-types",
        method: id ? "PATCH" : "POST",
        body: input,
      });
      return response.data;
    },
  });
}

/** DELETE /admin/option-types/{id}: owner only, and only a type no product uses (else 409 IN_USE). */
export function useDeleteOptionType(id: number) {
  return useMutation({
    mutationFn: () => clientFetch<void>({ bff: "/api/admin", path: `/option-types/${id}`, method: "DELETE" }),
  });
}

/** PUT /admin/option-types/sort: every type id in the new order. */
export function useSortOptionTypes() {
  return useMutation({
    mutationFn: (ids: number[]) => clientFetch<void>({ bff: "/api/admin", path: "/option-types/sort", method: "PUT", body: { ids } }),
  });
}

/** POST /admin/option-types/{id}/values (new) or PATCH .../values/{valueId} (edit). */
export function useSaveOptionValue(typeId: number, valueId: number | undefined) {
  return useMutation({
    mutationFn: async (input: OptionValueInput) => {
      const response = await clientFetch<ItemResponse<AdminOptionValue>>({
        bff: "/api/admin",
        path: valueId ? `/option-types/${typeId}/values/${valueId}` : `/option-types/${typeId}/values`,
        method: valueId ? "PATCH" : "POST",
        body: input,
      });
      return response.data;
    },
  });
}

/** DELETE /admin/option-types/{id}/values/{valueId}: owner only, and only an unused value (else 409 IN_USE). */
export function useDeleteOptionValue(typeId: number, valueId: number) {
  return useMutation({
    mutationFn: () => clientFetch<void>({ bff: "/api/admin", path: `/option-types/${typeId}/values/${valueId}`, method: "DELETE" }),
  });
}

/** PUT /admin/option-types/{id}/values/sort: every value id of the type in the new order. */
export function useSortOptionValues(typeId: number) {
  return useMutation({
    mutationFn: (ids: number[]) =>
      clientFetch<void>({ bff: "/api/admin", path: `/option-types/${typeId}/values/sort`, method: "PUT", body: { ids } }),
  });
}
