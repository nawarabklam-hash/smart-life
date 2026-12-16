"use client";

import { useMutation } from "@tanstack/react-query";
import { clientFetch } from "@/lib/api/client";
import type { ListResponse } from "@/lib/api/types";
import { AUDIT_PAGES_PER_LOAD, AUDIT_PER_PAGE, type AuditApiQuery, type AuditLog } from "./schemas";

/**
 * "Show more" (owner's design, 50 rows at a time): the next API page of the same filters through the
 * admin BFF (50 per page since REQ13 28).
 */
export function useMoreAuditLogs(query: AuditApiQuery) {
  return useMutation({
    mutationFn: async (firstPage: number) => {
      const pages = Array.from({ length: AUDIT_PAGES_PER_LOAD }, (_, index) => firstPage + index);
      const responses = await Promise.all(
        pages.map((page) =>
          clientFetch<ListResponse<AuditLog>>({
            bff: "/api/admin",
            path: "/audit-logs",
            query: { ...query, page, per_page: AUDIT_PER_PAGE },
          }),
        ),
      );
      return responses.flatMap((response) => response.data);
    },
  });
}
