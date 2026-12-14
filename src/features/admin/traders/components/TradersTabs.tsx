import { Tabs } from "@/components/admin/Tabs";
import { adminT } from "@/features/admin/i18n";
import { traderStatuses, tradersHref, type TraderStatus, type TradersQuery } from "../schemas";

/**
 * The four status tabs of SRS §6.8 (shared Tabs: sliding line, count pill hidden at zero). Pending's
 * pill is amber: it waits for the owner. Real links: a new tab starts on page 1 with no search.
 */
export function TradersTabs({ query, counts }: { query: TradersQuery; counts: Record<TraderStatus, number> }) {
  const t = adminT("Traders");
  return (
    <Tabs
      label={t("tabsLabel")}
      active={query.status}
      items={traderStatuses.map((status) => ({
        key: status,
        label: t(`tabs.${status}`),
        href: tradersHref({ status }),
        count: counts[status],
        tone: status === "pending" ? "warning" : undefined,
      }))}
    />
  );
}
