import { UsersRound } from "lucide-react";
import { ListPagination } from "@/components/admin/ListPagination";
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
    <div className="space-y-5">
      <header className="flex items-baseline gap-3">
        <h1 className="text-2xl/8 font-semibold">{t("title")}</h1>
        <p className="text-sm text-soft-foreground">{t("count", { count: customers.meta.total })}</p>
      </header>

      <CustomersFilters key={JSON.stringify({ ...query, page: undefined })} query={query} />

      {customers.data.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl bg-muted/60 px-4 py-12 text-center">
          <UsersRound className="size-8 text-muted-foreground" aria-hidden />
          <p className="mt-3 text-soft-foreground">{filtered ? t("emptyFiltered") : t("empty")}</p>
        </div>
      ) : (
        <CustomersTable customers={customers.data} />
      )}

      <ListPagination meta={customers.meta} href={(page) => customersHref({ ...query, page })} />
    </div>
  );
}
