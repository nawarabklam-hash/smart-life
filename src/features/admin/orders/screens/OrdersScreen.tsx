import Link from "next/link";
import { ReceiptText, X } from "lucide-react";
import { EmptyState } from "@/components/admin/EmptyState";
import { PageHeader } from "@/components/admin/PageHeader";
import { StatCard } from "@/components/admin/StatCard";
import { buttonVariants } from "@/components/admin/ui/button";
import { cn } from "@/lib/utils";
import { getAdminToken, requireAbility } from "@/features/admin/auth/session";
import { adminLocale, adminT } from "@/features/admin/i18n";
import { getAllGovernorates } from "@/features/locations/services";
import { ListPagination } from "@/components/admin/ListPagination";
import { isApiError } from "@/lib/api/errors";
import { OrdersFilters } from "../components/OrdersFilters";
import { OrdersTable } from "../components/OrdersTable";
import { StatusSet, StatusTabs } from "../components/StatusTabs";
import { filterKeys, orderStatuses, ordersHref, parseOrdersQuery, type OrderStatus, type OrdersQuery } from "../schemas";
import { countOrders, listOrders } from "../services";

type SearchParams = Record<string, string | string[] | undefined>;

/**
 * /admin/orders (SRS §6.4): every order, newest first and grouped by day, with a tab per status,
 * search, filter chips and pages.
 * Per request (token, search params), rendered inside the panel's <Suspense>.
 */
export async function OrdersScreen({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const t = adminT("Orders");
  await requireAbility("orders.manage");
  const token = await getAdminToken();
  if (!token) return null; // requireAbility already redirected; keeps the type narrow.

  const query = parseOrdersQuery(await searchParams);
  const [{ orders, rangeError, usedQuery }, governorates, stats] = await Promise.all([
    loadOrders(token, query),
    getAllGovernorates(adminLocale),
    loadStats(token),
  ]);
  const tabCounts = await loadTabCounts(token, query);
  const filtered = Boolean(query.q) || filterKeys.some((key) => query[key] !== undefined);
  // Remount the form when the URL changes (e.g. "clear all"), so its fields show the new values.
  const formKey = JSON.stringify({ ...query, page: undefined });

  return (
    <div data-page="themed" className="animate-page-in space-y-5">
      <PageHeader
        icon={ReceiptText}
        tone="blue"
        title={t("title")}
        description={t("intro")}
        meta={<span className="text-sm text-soft-foreground tabular-nums">{t("count", { count: orders.meta.total })}</span>}
      />

      {/* Quick figures from the API (counts only), each opening the list it counts. */}
      <ul className="stagger grid grid-cols-2 gap-3 lg:grid-cols-4">
        <li>
          <StatCard
            label={t("stats.waiting")}
            value={stats.waiting}
            valueClassName="text-warning"
            href={ordersHref({ status: ["PENDING_CONFIRMATION"] })}
          />
        </li>
        <li>
          <StatCard label={t("stats.today")} value={stats.today} href={ordersHref({ from: stats.day, to: stats.day })} />
        </li>
        <li>
          <StatCard label={t("stats.month")} value={stats.month} href={ordersHref({ from: stats.monthStart, to: stats.day })} />
        </li>
        <li>
          <StatCard
            label={t("stats.cancelled")}
            value={stats.cancelled}
            href={ordersHref({ status: ["CANCELLED"], from: stats.monthStart, to: stats.day })}
          />
        </li>
      </ul>

      <StatusTabs query={query} counts={tabCounts} />
      <StatusSet query={query} />

      <OrdersFilters key={formKey} query={query} governorates={governorates} />

      {rangeError ? (
        <p role="alert" className="rounded-lg bg-destructive/10 px-4 py-3 text-sm/6 text-destructive">
          {rangeError}
        </p>
      ) : null}

      {orders.data.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          tone="blue"
          title={filtered ? t("emptyFilteredTitle") : t("emptyTitle")}
          text={filtered ? t("emptyFiltered") : t("empty")}
          action={
            filtered ? (
              <Link href="/admin/orders" className={cn(buttonVariants({ variant: "outline" }), "h-10 gap-1.5 rounded-lg bg-card px-4")}>
                <X className="size-4" aria-hidden />
                {t("clear")}
              </Link>
            ) : null
          }
        />
      ) : (
        <OrdersTable orders={orders.data} />
      )}

      <ListPagination meta={orders.meta} href={(page) => ordersHref({ ...usedQuery, page })} />
    </div>
  );
}

/** Today and the first of the month as Damascus days (the API's dates are Damascus days). */
function damascusDays() {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Damascus", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  return { day, monthStart: `${day.slice(0, 8)}01` };
}

/** The four figures over the list: waiting for confirmation (its tab), today, this month, cancelled this month. */
async function loadStats(token: string) {
  const { day, monthStart } = damascusDays();
  const [waiting, today, month, cancelled] = await Promise.all([
    countOrders(token, { status: ["PENDING_CONFIRMATION"] }),
    countOrders(token, { from: day, to: day }),
    countOrders(token, { from: monthStart, to: day }),
    countOrders(token, { status: ["CANCELLED"], from: monthStart, to: day }),
  ]);
  return { day, monthStart, waiting, today, month, cancelled };
}

/**
 * How many orders each status tab holds, with the list's own search and filters (not its status).
 * One small count request per status until the list sends them in one go (BACKEND_REQUESTS item 2).
 */
async function loadTabCounts(token: string, query: OrdersQuery): Promise<Partial<Record<OrderStatus | "all", number>>> {
  const filter = { ...query, status: undefined, page: 1 };
  const statuses = [undefined, ...orderStatuses] as const;
  try {
    const totals = await Promise.all(statuses.map((status) => countOrders(token, { ...filter, status: status ? [status] : undefined })));
    return Object.fromEntries(statuses.map((status, index) => [status ?? "all", totals[index]]));
  } catch {
    return {}; // A bad date range: the list already says so; the tabs just show no counts.
  }
}

/**
 * A date range the server rejects (VALIDATION_FAILED, e.g. "to" before "from") shows the server's
 * message, and the list is loaded again without the dates so the page still works.
 */
async function loadOrders(token: string, query: OrdersQuery) {
  try {
    return { orders: await listOrders(token, query), usedQuery: query };
  } catch (error) {
    if (!isApiError(error) || error.code !== "VALIDATION_FAILED") throw error;
    const usedQuery = { ...query, from: undefined, to: undefined, page: 1 };
    const rangeError = Object.values(error.fieldErrors).flat()[0] ?? error.message;
    return { orders: await listOrders(token, usedQuery), rangeError, usedQuery };
  }
}
