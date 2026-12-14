import { notFound } from "next/navigation";
import { History } from "lucide-react";
import { EmptyState } from "@/components/admin/EmptyState";
import { ListPagination } from "@/components/admin/ListPagination";
import { SectionHeader } from "@/components/admin/SectionHeader";
import { getAdminToken, requireAbility } from "@/features/admin/auth/session";
import { adminT } from "@/features/admin/i18n";
import { listStaff } from "@/features/admin/staff/services";
import { isApiError } from "@/lib/api/errors";
import { AuditFilters, type AuditActor } from "../components/AuditFilters";
import { AuditList } from "../components/AuditList";
import { auditFilterKeys, auditHref, parseAuditQuery, type AuditQuery } from "../schemas";
import { listAuditLogs } from "../services";

type SearchParams = Record<string, string | string[] | undefined>;

/**
 * /admin/audit (SRS §6.13, the owner's, ability audit.view): every create, change and status move
 * in the panel, newest first, read only. Filters: who (the owner or a staff member), type, dates.
 */
export async function AuditScreen({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const t = adminT("Audit");
  const user = await requireAbility("audit.view");
  const token = await getAdminToken();
  if (!token) notFound(); // requireAbility already redirected to login; this keeps the type narrow.

  const query = parseAuditQuery(await searchParams);
  const [{ logs, rangeError, usedQuery }, staff] = await Promise.all([loadLogs(token, query), loadStaff(token)]);
  // The "who" menu: the owner first, then every staff account, the disabled ones too (they keep their rows).
  const actors: AuditActor[] = [{ id: user.id, name: user.name }, ...staff.map(({ id, name }) => ({ id, name }))];
  const filtered = auditFilterKeys.some((key) => query[key] !== undefined);

  return (
    <div data-page="themed" className="animate-page-in mx-auto max-w-4xl space-y-5">
      <SectionHeader icon={History} title={t("title")} count={t("count", { count: logs.meta.total })} description={t("intro")} />

      {/* Remount when the URL changes (e.g. "clear"), so the fields show the new values. */}
      <AuditFilters key={JSON.stringify({ ...query, page: undefined })} query={query} actors={actors} />

      {rangeError ? (
        <p role="alert" className="rounded-lg bg-destructive/10 px-4 py-3 text-sm/6 text-destructive">
          {rangeError}
        </p>
      ) : null}

      {logs.data.length === 0 ? (
        <EmptyState icon={History} title={filtered ? t("emptyFiltered") : t("empty")} />
      ) : (
        <AuditList logs={logs.data} />
      )}

      <ListPagination meta={logs.meta} href={(page) => auditHref({ ...usedQuery, page })} />
    </div>
  );
}

/**
 * A date range the server rejects (VALIDATION_FAILED, "to" before "from") shows the server's
 * message, and the log is loaded again without the dates so the page still works (as in orders).
 */
async function loadLogs(token: string, query: AuditQuery) {
  try {
    return { logs: await listAuditLogs(token, query), usedQuery: query };
  } catch (error) {
    if (!isApiError(error) || error.code !== "VALIDATION_FAILED") throw error;
    const usedQuery = { ...query, from: undefined, to: undefined, page: 1 };
    const rangeError = Object.values(error.fieldErrors).flat()[0] ?? error.message;
    return { logs: await listAuditLogs(token, usedQuery), rangeError, usedQuery };
  }
}

/** The staff for the "who" menu. Without staff.manage the menu just lists the owner. */
async function loadStaff(token: string) {
  try {
    return await listStaff(token);
  } catch (error) {
    if (isApiError(error) && error.status === 403) return [];
    throw error;
  }
}
