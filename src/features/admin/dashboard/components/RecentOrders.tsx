import Link from "next/link";
import { ReceiptText } from "lucide-react";
import { EmptyState } from "@/components/admin/EmptyState";
import { OrderStatusBadge } from "@/components/admin/OrderStatusBadge";
import { adminT } from "@/features/admin/i18n";
import { formatDateTime, formatPrice } from "@/lib/format";
import type { RecentOrder } from "../services";

/** The five newest orders (owner's design): number in the brand colour, customer, total, status. */
export function RecentOrders({ orders }: { orders: RecentOrder[] }) {
  const t = adminT("Dashboard");
  return (
    <section aria-labelledby="recent-title" className="overflow-hidden rounded-xl border border-line bg-card">
      <header className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
        <h2 id="recent-title" className="text-lg/[1.3] font-bold">
          {t("recentTitle")}
        </h2>
        <Link href="/admin/orders" className="text-sm font-medium text-primary hover:underline">
          {t("allOrders")}
        </Link>
      </header>
      {orders.length === 0 ? (
        <EmptyState icon={ReceiptText} tone="blue" title={t("recentEmptyTitle")} text={t("recentEmptyText")} className="m-4 mt-0" />
      ) : (
        <ul className="divide-y divide-line border-t border-line">
          {orders.map((order) => (
            <li key={order.id}>
              <Link
                href={`/admin/orders/${order.id}`}
                className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 transition-colors duration-150 hover:bg-row-hover focus-visible:bg-row-hover focus-visible:outline-none sm:px-5"
              >
                <bdi dir="ltr" className="font-mono text-[0.8125rem] font-semibold text-primary">
                  {order.number}
                </bdi>
                <span className="min-w-0 flex-1 truncate font-medium">{order.customer_name}</span>
                <span className="hidden text-[0.8125rem] text-soft-foreground sm:inline">{formatDateTime(order.submitted_at)}</span>
                <span dir="ltr" className="w-24 text-end font-latin font-semibold tabular-nums">
                  {formatPrice(order.total)}
                </span>
                {/* Fixed width, so the totals line up under each other. */}
                <span className="flex w-28 justify-end">
                  <OrderStatusBadge status={order.status} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
