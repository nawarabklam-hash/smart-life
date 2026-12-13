import { ReceiptText } from "lucide-react";
import { getAdminToken, requireAbility } from "@/features/admin/auth/session";
import { adminLocale, adminT } from "@/features/admin/i18n";
import { getAllGovernorates } from "@/features/locations/services";
import { ListPagination } from "@/components/admin/ListPagination";
import { isApiError } from "@/lib/api/errors";
import { OrdersFilters } from "../components/OrdersFilters";
import { OrdersTable } from "../components/OrdersTable";
import { StatusSet, StatusTabs } from "../components/StatusTabs";
import { filterKeys, ordersHref, parseOrdersQuery, type OrdersQuery } from "../schemas";
import { listOrders } from "../services";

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
  const [{ orders, rangeError, usedQuery }, governorates] = await Promise.all([
    loadOrders(token, query),
    getAllGovernorates(adminLocale),
  ]);
  const filtered = Boolean(query.q) || filterKeys.some((key) => query[key] !== undefined);
  // Remount the form when the URL changes (e.g. "clear all"), so its fields show the new values.
  const formKey = JSON.stringify({ ...query, page: undefined });

  return (
    <div className="space-y-5">
      <header className="flex items-baseline justify-between gap-3">
        <h1 className="text-2xl/8 font-semibold">{t("title")}</h1>
        <p className="text-sm text-soft-foreground">{t("count", { count: orders.meta.total })}</p>
      </header>

      <StatusTabs query={query} />
      <StatusSet query={query} />

      <OrdersFilters key={formKey} query={query} governorates={governorates} />

      {rangeError ? (
        <p role="alert" className="rounded-lg bg-destructive/10 px-4 py-3 text-sm/6 text-destructive">
          {rangeError}
        </p>
      ) : null}

      {orders.data.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl bg-muted/60 px-4 py-12 text-center">
          <ReceiptText className="size-8 text-muted-foreground" aria-hidden />
          <p className="mt-3 text-soft-foreground">{filtered ? t("emptyFiltered") : t("empty")}</p>
        </div>
      ) : (
        <OrdersTable orders={orders.data} />
      )}

      <ListPagination meta={orders.meta} href={(page) => ordersHref({ ...usedQuery, page })} />
    </div>
  );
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
