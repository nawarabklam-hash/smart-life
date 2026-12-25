import { io } from "next/cache";
import { Download, History } from "lucide-react";
import { EmptyState } from "@/components/admin/EmptyState";
import { buttonVariants } from "@/components/admin/ui/button";
import { FreshOnVisit } from "@/components/admin/FreshOnVisit";
import { SectionHeader } from "@/components/admin/SectionHeader";
import { requireAbilityWith } from "@/features/admin/auth/session";
import { adminT } from "@/features/admin/i18n";
import { listStaff } from "@/features/admin/staff/services";
import { isApiError } from "@/lib/api/errors";
import { damascusDays, shiftDay } from "@/lib/format";
import { AuditFeed } from "../components/AuditFeed";
import { AuditFilters, type AuditActor } from "../components/AuditFilters";
import { auditApiQuery } from "../period";
import { AUDIT_PAGES_PER_LOAD, auditExportHref, isAuditFiltered, parseAuditQuery, type AuditApiQuery } from "../schemas";
import { listAuditLogs } from "../services";

type SearchParams = Record<string, string | string[] | undefined>;

/**
 * /admin/audit (SRS §6.13, the owner's, ability audit.view): who did what and when, read only.
 * Filters always shown (who, kind of item, period: the last 7 days by default); the first 50 rows
 * come with the page and "show more" adds 50 at a time.
 */
export async function AuditScreen({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const t = adminT("Audit");
  const query = parseAuditQuery(await searchParams);
  await io(); // today's date belongs to the request, never to a prerender
  const { day: today } = damascusDays();
  const { user, data } = await requireAbilityWith("audit.view", (token) => Promise.all([loadLogs(token, auditApiQuery(query, today)), loadStaff(token)]));
  const [{ logs, total, rangeError, apiQuery }, staff] = await data;
  // The "who" menu: the owner first, then every staff account, the disabled ones too (they keep their rows).
  const actors: AuditActor[] = [{ id: user.id, name: user.name }, ...staff.map(({ id, name }) => ({ id, name }))];

  return (
    <div data-page="themed" className="animate-page-in mx-auto max-w-4xl space-y-5">
      <SectionHeader
        icon={History}
        title={t("title")}
        count={t("count", { count: total })}
        description={t("intro")}
        actions={
          total > 0 ? (
            // A plain download link through the admin BFF (REQ13 27): every row of the same filters.
            <a href={auditExportHref(apiQuery)} download className={buttonVariants({ variant: "outline", className: "h-10 gap-1.5 rounded-lg bg-card px-4" })}>
              <Download className="size-4" aria-hidden />
              {t("export")}
            </a>
          ) : null
        }
      />

      <AuditFilters query={query} actors={actors} />

      {rangeError ? (
        <p role="alert" className="rounded-lg bg-danger-soft px-4 py-3 text-sm/6 text-danger">
          {rangeError}
        </p>
      ) : null}

      {logs.length === 0 ? (
        <EmptyState icon={History} title={isAuditFiltered(query) ? t("emptyFiltered") : t("empty")} />
      ) : (
        // Its rows are its own (it adds more): a new visit starts from the newest ones.
        <FreshOnVisit>
          <AuditFeed key={JSON.stringify(apiQuery)} initial={logs} total={total} query={apiQuery} today={today} yesterday={shiftDay(today, -1)} />
        </FreshOnVisit>
      )}
    </div>
  );
}

/** The first page (50 rows) of the filters. */
async function firstRows(token: string, apiQuery: AuditApiQuery) {
  const pages = await Promise.all(Array.from({ length: AUDIT_PAGES_PER_LOAD }, (_, index) => listAuditLogs(token, apiQuery, index + 1)));
  const seen = new Set<number>();
  const logs = pages.flatMap((page) => page.data).filter((log) => !seen.has(log.id) && seen.add(log.id));
  return { logs, total: pages[0]?.meta.total ?? 0 };
}

/**
 * A date range the server rejects (VALIDATION_FAILED, "to" before "from") shows the server's
 * message, and the log is loaded again without the dates so the page still works (as in orders).
 */
async function loadLogs(token: string, apiQuery: AuditApiQuery) {
  try {
    return { ...(await firstRows(token, apiQuery)), apiQuery, rangeError: undefined };
  } catch (error) {
    if (!isApiError(error) || error.code !== "VALIDATION_FAILED") throw error;
    const usedQuery = { ...apiQuery, from: undefined, to: undefined };
    const rangeError = Object.values(error.fieldErrors).flat()[0] ?? error.message;
    return { ...(await firstRows(token, usedQuery)), apiQuery: usedQuery, rangeError };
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
