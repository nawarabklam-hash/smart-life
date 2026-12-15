import "server-only";
import { apiGet } from "@/lib/api/server";
import type { ListResponse } from "@/lib/api/types";
import { adminLocale } from "../i18n";
import { AUDIT_PER_PAGE, type AuditApiQuery, type AuditLog } from "./schemas";

/**
 * GET /admin/audit-logs (SRS §6.13, owner only): newest first, with actor, type and date filters.
 * Per request with the admin's token, never "use cache": the rows may hold wholesale prices.
 */
export function listAuditLogs(token: string, query: AuditApiQuery, page: number): Promise<ListResponse<AuditLog>> {
  return apiGet<ListResponse<AuditLog>>({
    path: "/admin/audit-logs",
    locale: adminLocale,
    token,
    query: { ...query, page, per_page: AUDIT_PER_PAGE },
  });
}
