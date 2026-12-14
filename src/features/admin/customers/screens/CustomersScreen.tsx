import { UsersRound } from "lucide-react";
import { EmptyState } from "@/components/admin/EmptyState";
import { ListPagination } from "@/components/admin/ListPagination";
import { PageHeader } from "@/components/admin/PageHeader";
import { adminT } from "@/features/admin/i18n";
import { CustomersFilters } from "../components/CustomersFilters";
import { CustomersOverview } from "../components/CustomersOverview";
import { CustomersTable } from "../components/CustomersTable";
import { customersAccess } from "../load";
import { customersHref, parseCustomersQuery } from "../schemas";
import { countCustomers, countTraders, listCustomers } from "../services";

type SearchParams = Record<string, string | string[] | undefined>;


/**
 * /admin/customers (SRS §6.7): customers and traders, with search, type and status filters, and pages.
 * Over the list (owner's design): three counts from the API, and a bar when traders wait for approval;
 * the trader figures, the bar and approve / reject need traders.manage, so staff without it see the
 * total only.
 */
export async function CustomersScreen({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const t = adminT("Customers");
  const { token, canTraders } = await customersAccess();
  const query = parseCustomersQuery(await searchParams);
  const filtered = Boolean(query.q || query.type || query.status);
  const [customers, total, traders] = await Promise.all([
    listCustomers(token, query),
    // Without filters the list's own total is the figure; with them, one small count request.
    filtered ? countCustomers(token) : null,
    canTraders ? Promise.all([countTraders(token, "pending"), countTraders(token, "approved")]) : null,
  ]);
  const [pending, approved] = traders ?? [0, 0];

  return (
    <div data-page="themed" className="animate-page-in space-y-5">
      <PageHeader
        icon={UsersRound}
        tone="blue"
        title={t("title")}
        description={t("intro")}
        meta={<span className="text-sm text-soft-foreground tabular-nums">{t("count", { count: customers.meta.total })}</span>}
      />

      <CustomersOverview total={total ?? customers.meta.total} traders={traders ? { pending, approved } : null} />

      <CustomersFilters key={JSON.stringify({ ...query, page: undefined })} query={query} />

      {customers.data.length === 0 ? (
        <EmptyState
          icon={UsersRound}
          tone="blue"
          title={filtered ? t("emptyFilteredTitle") : t("emptyTitle")}
          text={filtered ? t("emptyFiltered") : t("empty")}
        />
      ) : (
        <CustomersTable customers={customers.data} canTraders={canTraders} />
      )}

      <ListPagination meta={customers.meta} href={(page) => customersHref({ ...query, page })} />
    </div>
  );
}
