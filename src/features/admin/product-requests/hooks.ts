"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { clientFetch } from "@/lib/api/client";
import type { ItemResponse } from "@/lib/api/types";
import type { AdminProductRequest, RequestStatus } from "./schemas";

/** After a change the sidebar's badge is read again; the list is a Server Component, refreshed by the caller. */
function useRequestChange<T>(send: (input: T) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: send,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["admin", "nav-counts"] }),
  });
}

/** PATCH /admin/product-requests/{id}: new, available or declined. */
export const useSetRequestStatus = (id: number) =>
  useRequestChange((status: RequestStatus) =>
    clientFetch<ItemResponse<AdminProductRequest>>({ bff: "/api/admin", path: `/product-requests/${id}`, method: "PATCH", body: { status } }),
  );

/** DELETE /admin/product-requests/{id}, with its picture. */
export const useDeleteRequest = (id: number) =>
  useRequestChange<void>(() => clientFetch<void>({ bff: "/api/admin", path: `/product-requests/${id}`, method: "DELETE" }));
