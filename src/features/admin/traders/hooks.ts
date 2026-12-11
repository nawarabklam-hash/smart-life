"use client";

import { useMutation } from "@tanstack/react-query";
import { clientFetch } from "@/lib/api/client";
import type { ItemResponse } from "@/lib/api/types";
import type { AdminTraderDetail, TraderAction } from "./schemas";

/**
 * POST /admin/traders/{id}/{approve|reject|suspend|reactivate} (SRS §4.3), with the reason for
 * reject and suspend. A move the current status does not allow is 409 STATE_CONFLICT.
 */
export function useTraderAction(id: number) {
  return useMutation({
    mutationFn: ({ action, reason }: { action: TraderAction; reason?: string }) =>
      clientFetch<ItemResponse<AdminTraderDetail>>({
        bff: "/api/admin",
        path: `/traders/${id}/${action}`,
        method: "POST",
        body: reason === undefined ? undefined : { reason },
      }),
  });
}
