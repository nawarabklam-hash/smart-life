import { PackageSearch } from "lucide-react";
import { EmptyState } from "@/components/admin/EmptyState";
import { ListPagination } from "@/components/admin/ListPagination";
import { SectionHeader } from "@/components/admin/SectionHeader";
import { Tabs } from "@/components/admin/Tabs";
import { adminT } from "@/features/admin/i18n";
import { RequestCard } from "../components/RequestCard";
import { RequestsSearch } from "../components/RequestsSearch";
import { parseRequestsQuery, requestStatuses, requestsHref } from "../schemas";
import { loadProductRequests } from "../services";

type SearchParams = Record<string, string | string[] | undefined>;

/**
 * /admin/product-requests (owner, 2026-12-30): products customers asked for and the store does not
 * have. Tabs by status with their counts, an instant search, and a card per request with everything
 * on it: the picture, the words, who asked and how to reach them.
 */
export async function ProductRequestsScreen({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const t = adminT("ProductRequests");
  const query = parseRequestsQuery(await searchParams);
  const { requests, canCustomers } = await loadProductRequests(query);

  return (
    <div data-page="themed" className="animate-page-in space-y-5">
      <SectionHeader icon={PackageSearch} title={t("title")} description={t("intro")} count={t("count", { count: requests.meta.total })} />
      <Tabs
        label={t("tabsLabel")}
        active={query.status}
        items={requestStatuses.map((status) => ({
          key: status,
          label: t(`status.${status}`),
          href: requestsHref({ status, q: query.q }),
          count: requests.meta.status_counts[status],
          tone: status === "new" ? "warning" : undefined,
        }))}
      />
      <RequestsSearch key={query.status} query={query} />
      {requests.data.length === 0 ? (
        <EmptyState
          icon={PackageSearch}
          title={query.q ? t("emptyFiltered") : t(`empty.${query.status}`)}
          text={query.q ? t("emptyFilteredText") : t("emptyText")}
        />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {requests.data.map((request) => (
            <li key={request.id} className="flex">
              <RequestCard request={request} canCustomers={canCustomers} />
            </li>
          ))}
        </ul>
      )}
      <ListPagination meta={requests.meta} href={(page) => requestsHref({ ...query, page })} />
    </div>
  );
}
