import Link from "next/link";
import { adminT } from "@/features/admin/i18n";
import { cn } from "@/lib/utils";
import { ordersHref, type OrderStatus, type OrdersQuery } from "../schemas";

/**
 * One tab per order status, in the order the team works through them (SRS §5, §6.4), plus "all".
 * Each tab keeps the other filters. Statuses stay apart ("confirmed" and "preparing"): the owner
 * prefers them so. A link with several statuses (the home page's "not shipped yet", REQ7) selects no
 * tab and lists its statuses under the tabs. No counts until the API sends them per status.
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

export function StatusTabs({ query }: { query: OrdersQuery }) {
  const t = adminT("Orders");
  return (
    <nav aria-label={t("tabsLabel")} className="-mx-4 overflow-x-auto px-4 md:-mx-6 md:px-6">
      <ul className="flex min-w-max gap-1 border-b">
        {tabs.map((status) => {
          const active = status ? query.status?.length === 1 && query.status[0] === status : query.status === undefined;
          return (
            <li key={status ?? "all"}>
              <Link
                href={ordersHref({ ...query, status: status ? [status] : undefined, page: 1 })}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "-mb-px flex h-11 items-center border-b-2 px-3 text-sm font-medium whitespace-nowrap transition-colors duration-200",
                  active ? "border-primary text-primary" : "border-transparent text-soft-foreground hover:text-foreground",
                )}
              >
                {status ? t(`tab.${status}`) : t("tab.all")}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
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
