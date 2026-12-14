import Link from "next/link";
import { History } from "lucide-react";
import { ListPagination } from "@/components/admin/ListPagination";
import { OrderStatusBadge } from "@/components/admin/OrderStatusBadge";
import { adminT } from "@/features/admin/i18n";
import { formatDateTime, formatPrice } from "@/lib/format";
import type { ListResponse } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { couponHref, type CouponUsage } from "../schemas";

/**
 * The orders that used the coupon, with their statuses (SRS §6.9). A "returned" use is one whose
 * order was cancelled: it no longer counts against the limits. Each row opens its order.
 */
export function CouponUsages({ couponId, usages }: { couponId: number; usages: ListResponse<CouponUsage> }) {
  const t = adminT("Coupons.usages");

  return (
    <section className="rounded-xl border border-line bg-card p-4 sm:p-5">
      <h2 className="mb-3 flex items-center gap-2 text-base font-semibold">
        <span className="flex size-8 items-center justify-center rounded-lg bg-warning-soft text-warning">
          <History className="size-4.5" aria-hidden />
        </span>
        {t("title")}
        <span className="text-sm font-normal text-soft-foreground">({usages.meta.total})</span>
      </h2>

      {usages.data.length === 0 ? (
        <p className="rounded-lg border border-dashed border-line px-3 py-6 text-center text-sm text-soft-foreground">{t("empty")}</p>
      ) : (
        <ul className="divide-y divide-line">
          {usages.data.map((usage) => (
            <li key={`${usage.order_id}-${usage.created_at}`}>
              <Link
                href={`/admin/orders/${usage.order_id}`}
                className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-3 transition-colors duration-300 hover:bg-row-hover sm:flex-nowrap"
              >
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <bdi dir="ltr" className="font-mono text-[0.8125rem] font-semibold">
                      {usage.order_number}
                    </bdi>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-xs font-semibold",
                        usage.status === "active" ? "bg-brand-soft text-info" : "bg-muted text-soft-foreground",
                      )}
                    >
                      {t(`status.${usage.status}`)}
                    </span>
                  </span>
                  <span className="mt-0.5 block truncate text-sm text-soft-foreground">
                    {usage.user.name ?? t("noName")} · {formatDateTime(usage.created_at)}
                  </span>
                </span>
                {usage.discount_total ? (
                  <span dir="ltr" className="font-latin text-sm font-semibold tabular-nums">
                    {`-${formatPrice(usage.discount_total)}`}
                  </span>
                ) : null}
                <OrderStatusBadge status={usage.order_status} />
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-3 empty:hidden">
        <ListPagination meta={usages.meta} href={(page) => couponHref(couponId, page)} />
      </div>
    </section>
  );
}
