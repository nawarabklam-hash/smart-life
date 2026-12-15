import { Tabs } from "@/components/admin/Tabs";
import { adminT } from "@/features/admin/i18n";
import { traderStatuses, tradersHref, type TraderStatusCounts, type TradersQuery } from "../schemas";

/**
 * The four status tabs of SRS §6.8 (shared Tabs: sliding line, count pill hidden at zero). Pending's
 * pill is amber: it waits for the owner. Real links: a new tab keeps the search and sort (the counts are for that search) and starts on page 1.
 */
export function TradersTabs({ query, counts }: { query: TradersQuery; counts: TraderStatusCounts }) {
  const t = adminT("Traders");
  return (
    <Tabs
      label={t("tabsLabel")}
      active={query.status}
      items={traderStatuses.map((status) => ({
        key: status,
        label: t(`tabs.${status}`),
        href: tradersHref({ status, q: query.q, sort: query.sort }),
        count: counts[status],
        tone: status === "pending" ? "warning" : undefined,
      }))}
    />
  );
}
