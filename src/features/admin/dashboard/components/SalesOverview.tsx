import { ArrowDown, ArrowUp } from "lucide-react";
import { StatCard } from "@/components/admin/StatCard";
import { adminT } from "@/features/admin/i18n";
import { formatDateRange, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { PeriodQuery } from "../schemas";
import type { Dashboard } from "../services";
import { PeriodPicker } from "./PeriodPicker";

type Sales = NonNullable<Dashboard["sales"]>;

export type SalesComparison = {
  /** The same number of days before the period, for the change badges. */
  previous: { from: string; to: string; orders: number; delivered: number } | null;
  delivered: number;
};

/**
 * The top of the owner's home (owner's design): the period, then the figures. Sales (retail and
 * wholesale, each as the server sends it: there is no combined total yet, and prices are never added
 * up here), the number of orders and how many of them are delivered, the counts with their change
 * against the same number of days before. Owner only (dashboard.sales).
 */
export function SalesOverview({
  sales,
  current,
  rangeError,
  comparison,
}: {
  sales: Sales;
  current: PeriodQuery;
  rangeError?: string;
  comparison: SalesComparison;
}) {
  const t = adminT("Dashboard");
  const previous = comparison.previous;

  return (
    <section aria-labelledby="sales-title" className="space-y-3">
      <PeriodPicker title={t("overviewTitle")} titleId="sales-title" current={current} />
      {rangeError ? (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm/6 text-destructive">
          {rangeError}
        </p>
      ) : null}

      <div className="stagger grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {/* The highlighted card: navy fill, light text (9:1 and more). */}
        <div className="grid content-between gap-3 rounded-xl bg-navy p-4 pt-5 text-white sm:col-span-2">
          <div className="grid gap-0.5">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-sm font-medium text-nav-text">{t("salesTitle")}</p>
              {sales.from && sales.to ? <p className="text-[0.8125rem] text-nav-text">{formatDateRange(sales.from, sales.to)}</p> : null}
            </div>
            {previous ? (
              <p className="text-[0.8125rem] text-nav-label">{t("comparedTo", { range: formatDateRange(previous.from, previous.to) })}</p>
            ) : null}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-[0.8125rem] text-nav-label">{t("retailTotal")}</p>
              <p dir="ltr" className="text-end font-latin text-3xl/10 font-bold tabular-nums">
                {formatPrice(sales.retail_total ?? "0.00")}
              </p>
            </div>
            <div>
              <p className="text-[0.8125rem] text-nav-label">{t("wholesaleTotal")}</p>
              <p dir="ltr" className="text-end font-latin text-3xl/10 font-bold tabular-nums">
                {formatPrice(sales.wholesale_total ?? "0.00")}
              </p>
            </div>
          </div>
        </div>
        <StatCard
          label={t("ordersCount")}
          value={sales.orders_count ?? 0}
          hint={previous ? <Change now={sales.orders_count ?? 0} before={previous.orders} /> : undefined}
        />
        <StatCard
          label={t("delivered")}
          value={comparison.delivered}
          hint={previous ? <Change now={comparison.delivered} before={previous.delivered} /> : undefined}
        />
      </div>
    </section>
  );
}

/** Up or down against the period before, in percent of a count. Nothing when the period before had none. */
function Change({ now, before }: { now: number; before: number }) {
  const t = adminT("Dashboard");
  if (before === 0) return <span>{t("noComparison")}</span>;
  const percent = Math.round(((now - before) / before) * 100);
  const up = percent >= 0;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-semibold",
        up ? "bg-success-soft text-success" : "bg-danger-soft text-danger",
      )}
    >
      {up ? <ArrowUp className="size-3" aria-hidden /> : <ArrowDown className="size-3" aria-hidden />}
      <bdi dir="ltr" className="font-latin">
        {Math.abs(percent)}%
      </bdi>
      <span className="sr-only">{up ? t("changeUp") : t("changeDown")}</span>
    </span>
  );
}
