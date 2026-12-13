import Link from "next/link";
import { adminT } from "@/features/admin/i18n";
import { Tabs } from "@/components/admin/Tabs";
import { ordersHref, type OrderStatus, type OrdersQuery } from "../schemas";

/**
 * One tab per order status, in the order the team works through them (SRS §5, §6.4), plus "all".
 * Each tab keeps the other filters. Statuses stay apart ("confirmed" and "preparing"): the owner
 * prefers them so. A link with several statuses (the home page's "not shipped yet", REQ7) selects no
 * tab and lists its statuses under the tabs. Each tab shows its count (hidden at zero).
 * On phones the row scrolls sideways.
 */
const tabs: (OrderStatus | undefined)[] = [
  undefined,
  "PENDING_RECEIPT_REVIEW",
  "PENDING_CONFIRMATION",
  "CONFIRMED",
  "PREPARING",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "RECEIPT_REJECTED",
  "CANCELLED",
];

export function StatusTabs({ query, counts }: { query: OrdersQuery; counts: Partial<Record<OrderStatus | "all", number>> }) {
  const t = adminT("Orders");
  const active = query.status?.length === 1 ? query.status[0] : query.status ? "several" : "all";
  return (
    <Tabs
      label={t("tabsLabel")}
      active={active ?? "all"}
      items={tabs.map((status) => ({
        key: status ?? "all",
        label: status ? t(`tab.${status}`) : t("tab.all"),
        href: ordersHref({ ...query, status: status ? [status] : undefined, page: 1 }),
        count: counts[status ?? "all"],
      }))}
    />
  );
}

/** Several statuses at once (a link from the home page): which ones, and a way back to all. */
export function StatusSet({ query }: { query: OrdersQuery }) {
  const t = adminT("Orders");
  if (!query.status || query.status.length < 2) return null;
  return (
    <p className="flex flex-wrap items-center gap-2 text-sm">
      <span className="text-soft-foreground">{t("statusSet")}</span>
      {query.status.map((status) => (
        <span key={status} className="rounded-full bg-brand-soft px-2.5 py-0.5 font-medium text-brand-ink">
          {t(`tab.${status}`)}
        </span>
      ))}
      <Link href={ordersHref({ ...query, status: undefined, page: 1 })} className="font-medium text-primary hover:underline">
        {t("statusSetClear")}
      </Link>
    </p>
  );
}
