"use client";

import { useMutation } from "@tanstack/react-query";
import { clientFetch } from "@/lib/api/client";
import type { ListResponse } from "@/lib/api/types";
import { AUDIT_PAGES_PER_LOAD, AUDIT_PER_PAGE, type AuditApiQuery, type AuditLog } from "./schemas";

/**
 * "Show more" (owner's design, 50 rows at a time): the next two API pages of the same filters through
 * the admin BFF. The API allows 25 per page, so two pages are asked together.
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
