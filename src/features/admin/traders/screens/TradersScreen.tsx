import { Store } from "lucide-react";
import { EmptyState } from "@/components/admin/EmptyState";
import { ListPagination } from "@/components/admin/ListPagination";
import { SectionHeader } from "@/components/admin/SectionHeader";
import { adminT } from "@/features/admin/i18n";
import { TradersSearch } from "../components/TradersSearch";
import { TradersTable } from "../components/TradersTable";
import { TradersTabs } from "../components/TradersTabs";
import { tradersAccess } from "../load";
import { parseTradersQuery, traderStatuses, tradersHref, type TraderStatus, type TradersQuery } from "../schemas";
import { countTraders, listTraders } from "../services";

type SearchParams = Record<string, string | string[] | undefined>;

/**
 * /admin/traders (SRS §6.8, the owner's), in the customers page's style: four tabs by status with
 * their counts (from the API), pending oldest first, an instant search inside the tab, and pages.
 * With no tab in the URL it opens "pending" when traders wait, else "approved" (owner's design).
 */
export async function TradersScreen({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const t = adminT("Traders");
  const { token } = await tradersAccess();
  const urlQuery = parseTradersQuery(await searchParams);
  const totals = await Promise.all(traderStatuses.map((status) => countTraders(token, status)));
  const counts = Object.fromEntries(traderStatuses.map((status, index) => [status, totals[index]])) as Record<TraderStatus, number>;
  const query: TradersQuery = { ...urlQuery, status: urlQuery.status ?? (counts.pending > 0 ? "pending" : "approved") };
  const traders = await listTraders(token, query);

  return (
    <div data-page="themed" className="animate-page-in space-y-5">
      <SectionHeader
        icon={Store}
        title={t("title")}
        description={t("intro")}
        count={t("count", { count: traders.meta.total })}
      />

      <TradersTabs query={query} counts={counts} />
      <TradersSearch key={JSON.stringify(query)} query={query} />

      {traders.data.length === 0 ? (
        <EmptyState
          icon={Store}
          title={query.q ? t("emptyFiltered") : t(`empty.${query.status}`)}
          text={query.q ? t("emptyFilteredText") : t("emptyText")}
        />
      ) : (
        <TradersTable traders={traders.data} status={query.status} />
      )}

      <ListPagination meta={traders.meta} href={(page) => tradersHref({ ...query, page })} />
    </div>
  );
}
