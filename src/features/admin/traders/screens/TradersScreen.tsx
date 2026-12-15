import { Store } from "lucide-react";
import { EmptyState } from "@/components/admin/EmptyState";
import { ListPagination } from "@/components/admin/ListPagination";
import { SectionHeader } from "@/components/admin/SectionHeader";
import { adminT } from "@/features/admin/i18n";
import { TradersSearch } from "../components/TradersSearch";
import { TradersTable } from "../components/TradersTable";
import { TradersTabs } from "../components/TradersTabs";
import { tradersAccess } from "../load";
import { parseTradersQuery, tradersHref, type TradersQuery } from "../schemas";
import { listTraders } from "../services";

type SearchParams = Record<string, string | string[] | undefined>;

/**
 * /admin/traders (SRS §6.8, the owner's), in the customers page's style: four tabs by status with
 * their counts (meta.status_counts), pending oldest first, an instant search inside the tab, and pages.
 * With no tab in the URL it opens "pending" when traders wait, else "approved" (owner's design).
 */
export async function TradersScreen({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const t = adminT("Traders");
  const { token } = await tradersAccess();
  const urlQuery = parseTradersQuery(await searchParams);
  // One request gives the tab and every tab's count. With no tab in the URL, pending opens first;
  // when nobody waits, approved does (a second request only then).
  let query: TradersQuery = { ...urlQuery, status: urlQuery.status ?? "pending" };
  let traders = await listTraders(token, query);
  if (!urlQuery.status && traders.meta.status_counts.pending === 0) {
    query = { ...query, status: "approved" };
    traders = await listTraders(token, query);
  }
  const counts = traders.meta.status_counts;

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
        <TradersTable traders={traders.data} query={query} />
      )}

      <ListPagination meta={traders.meta} href={(page) => tradersHref({ ...query, page })} />
    </div>
  );
}
