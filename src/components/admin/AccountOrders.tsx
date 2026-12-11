import Link from "next/link";
import { ReceiptText } from "lucide-react";
import { ListPagination } from "@/components/admin/ListPagination";
import { OrderStatusBadge } from "@/components/admin/OrderStatusBadge";
import { formatDateTime, formatPrice } from "@/lib/format";
import type { components } from "@/lib/api/schema";
import type { ListResponse } from "@/lib/api/types";

type AdminOrderListItem = components["schemas"]["AdminOrderListItem"];

/**
 * An account's orders, newest first, on the customer page (SRS §6.7) and the trader page (§6.8).
 * Each row opens its order; `pageHref` keeps the pages in the hosting page's own URL.
 */
export function AccountOrders({
  orders,
  title,
  empty,
  pageHref,
}: {
  orders: ListResponse<AdminOrderListItem>;
  title: string;
  empty: string;
  pageHref: (page: number) => string;
}) {

  return (
    <section className="rounded-xl p-4 ring-1 ring-foreground/10 sm:p-5">
      <h2 className="mb-3 flex items-center gap-2 text-base font-semibold">
        <ReceiptText className="size-5 text-primary" aria-hidden />
        {title}
        <span className="text-sm font-normal text-soft-foreground">({orders.meta.total})</span>
      </h2>

      {orders.data.length === 0 ? (
        <p className="rounded-lg bg-muted px-3 py-4 text-center text-sm text-soft-foreground">{empty}</p>
      ) : (
        <ul className="divide-y">
          {orders.data.map((order) => (
            <li key={order.id}>
              <Link
                href={`/admin/orders/${order.id}`}
                className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-3 transition-colors duration-300 hover:bg-muted/40 sm:flex-nowrap"
              >
                <span className="min-w-0 flex-1">
                  <bdi dir="ltr" className="font-mono text-[0.8125rem] font-semibold">
                    {order.number}
                  </bdi>
                  <span className="mt-0.5 block text-sm text-soft-foreground">{formatDateTime(order.submitted_at)}</span>
                </span>
                <span dir="ltr" className="font-latin text-sm font-semibold tabular-nums">
                  {formatPrice(order.total)}
                </span>
                <OrderStatusBadge status={order.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-3 empty:hidden">
        <ListPagination meta={orders.meta} href={pageHref} />
      </div>
    </section>
  );
}
