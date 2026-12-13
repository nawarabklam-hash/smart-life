import { UsersRound } from "lucide-react";
import { EmptyState } from "@/components/admin/EmptyState";
import { ListPagination } from "@/components/admin/ListPagination";
import { PageHeader } from "@/components/admin/PageHeader";
import { adminT } from "@/features/admin/i18n";
import { CustomersFilters } from "../components/CustomersFilters";
import { CustomersTable } from "../components/CustomersTable";
import { customersAccess } from "../load";
import { customersHref, parseCustomersQuery } from "../schemas";
import { listCustomers } from "../services";

type SearchParams = Record<string, string | string[] | undefined>;

/** /admin/customers (SRS §6.7): customers and traders, with search, type and status filters, and pages. */
export async function CustomersScreen({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const t = adminT("Customers");
  const { token } = await customersAccess();
  const query = parseCustomersQuery(await searchParams);
  const customers = await listCustomers(token, query);
  const filtered = Boolean(query.q || query.type || query.status);

  return (
    <div data-page="themed" className="animate-page-in space-y-5">
      <PageHeader
        icon={UsersRound}
        tone="green"
        title={t("title")}
        description={t("intro")}
        meta={<span className="text-sm text-soft-foreground tabular-nums">{t("count", { count: customers.meta.total })}</span>}
      />

      <CustomersFilters key={JSON.stringify({ ...query, page: undefined })} query={query} />

      {customers.data.length === 0 ? (
        <EmptyState
          icon={UsersRound}
          tone="green"
          title={filtered ? t("emptyFilteredTitle") : t("emptyTitle")}
          text={filtered ? t("emptyFiltered") : t("empty")}
        />
      ) : (
        <CustomersTable customers={customers.data} />
      )}

      <ListPagination meta={customers.meta} href={(page) => customersHref({ ...query, page })} />
    </div>
  );
}
