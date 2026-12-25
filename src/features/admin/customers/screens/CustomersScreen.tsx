import { io } from "next/cache";
import Link from "next/link";
import { UsersRound, X } from "lucide-react";
import { EmptyState } from "@/components/admin/EmptyState";
import { ListPagination } from "@/components/admin/ListPagination";
import { figure } from "@/components/admin/figure";
import { SectionHeader } from "@/components/admin/SectionHeader";
import { adminT } from "@/features/admin/i18n";
import { isApiError } from "@/lib/api/errors";
import { damascusDays, formatDateRange } from "@/lib/format";
import { CustomersFilters } from "../components/CustomersFilters";
import { CustomersOverview } from "../components/CustomersOverview";
import { CustomersTable } from "../components/CustomersTable";
import { customersAccess } from "../load";
import { customersHref, parseCustomersQuery, type CustomersQuery } from "../schemas";
import { countCustomers, countTraders, listCustomers } from "../services";

type SearchParams = Record<string, string | string[] | undefined>;


/**
 * /admin/customers (SRS §6.7): customers and traders, with search, type and status filters, and pages.
 * Over the list (owner's design): counts from the API (all accounts, new this month, and traders
 * waiting), and a bar when traders wait for approval; the trader figure, the bar and approve / reject
 * need traders.manage. The headers sort on the server (REQ9); `from` / `to` filter by sign-up day.
 */
export async function CustomersScreen({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const t = adminT("Customers");
  const query = parseCustomersQuery(await searchParams);
  await io(); // today's date belongs to the request, never to a prerender
  const { day, monthStart } = damascusDays();
  const { token, data, canTraders } = await customersAccess((token) =>
    Promise.all([
      loadCustomers(token, query),
      // The list's own total counts only when nothing narrows it; else one small count request.
      figure(countCustomers(token)),
      figure(countCustomers(token, { from: monthStart, to: day })),
    ]),
  );
  const [[{ customers, usedQuery }, total, newThisMonth], pending] = await Promise.all([
    data,
    canTraders ? figure(countTraders(token, "pending")) : undefined,
  ]);
  const filtered = Boolean(usedQuery.q || usedQuery.type || usedQuery.status || usedQuery.from || usedQuery.to);
  const newHref = customersHref({ from: monthStart, to: day });

  return (
    <div data-page="themed" className="animate-page-in space-y-5">
      <SectionHeader
        icon={UsersRound}
        title={t("title")}
        description={t("intro")}
        count={t("count", { count: customers.meta.total })}
      />

      <CustomersOverview total={total} newThisMonth={newThisMonth} newHref={newHref} pending={pending} />

      <CustomersFilters key={JSON.stringify({ ...usedQuery, q: undefined, page: undefined })} query={usedQuery} />

      {usedQuery.from && usedQuery.to ? (
        <p className="flex flex-wrap items-center gap-2 text-sm">
          <span className="rounded-full bg-brand-soft px-3 py-1 font-medium text-brand-ink">
            {t("signedUp", { range: formatDateRange(usedQuery.from, usedQuery.to) })}
          </span>
          <Link
            href={customersHref({ ...usedQuery, from: undefined, to: undefined, page: 1 })}
            className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
          >
            <X className="size-3.5" aria-hidden />
            {t("signedUpClear")}
          </Link>
        </p>
      ) : null}

      {customers.data.length === 0 ? (
        <EmptyState
          icon={UsersRound}
          title={filtered ? t("emptyFilteredTitle") : t("emptyTitle")}
          text={filtered ? t("emptyFiltered") : t("empty")}
        />
      ) : (
        <CustomersTable customers={customers.data} query={usedQuery} canTraders={canTraders} />
      )}

      <ListPagination meta={customers.meta} href={(page) => customersHref({ ...usedQuery, page })} />
    </div>
  );
}

/**
 * A sign-up range the server rejects (VALIDATION_FAILED, e.g. "to" before "from", typed in the URL)
 * loads the list again without the dates, so the page still works.
 */
async function loadCustomers(token: string, query: CustomersQuery) {
  try {
    return { customers: await listCustomers(token, query), usedQuery: query };
  } catch (error) {
    if (!isApiError(error) || error.code !== "VALIDATION_FAILED") throw error;
    const usedQuery = { ...query, from: undefined, to: undefined, sort: undefined, page: 1 };
    return { customers: await listCustomers(token, usedQuery), usedQuery };
  }
}
