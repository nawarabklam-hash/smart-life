import Link from "next/link";
import { adminT } from "@/features/admin/i18n";
import { cn } from "@/lib/utils";
import { ordersHref, type OrderStatus, type OrdersQuery } from "../schemas";

/**
 * One tab per order status, in the order the team works through them (SRS §5, §6.4), plus "all".
 * Each tab keeps the other filters. Statuses are not grouped ("confirmed" + "preparing") because the
 * list filters one status at a time (BACKEND_REQUESTS item 1), and the tabs carry no counts until the
 * API sends them per status. On phones the row scrolls sideways.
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
          const active = query.status === status;
          return (
            <li key={status ?? "all"}>
              <Link
                href={ordersHref({ ...query, status, page: 1 })}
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
