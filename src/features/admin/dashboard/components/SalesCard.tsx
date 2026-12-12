import { adminT } from "@/features/admin/i18n";
import { formatCount, formatDateRange, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { PeriodQuery } from "../schemas";
import type { Dashboard } from "../services";
import { PeriodPicker } from "./PeriodPicker";

type Sales = NonNullable<Dashboard["sales"]>;

/**
 * Owner-only sales for the period (SRS §6.2): today, this week, this month (default) or a custom
 * range, in the URL (the period header is PeriodPicker). Shows the order count and the retail and
 * wholesale totals each as sent: the contract has no combined total, and prices are never added up
 * on the client (CLAUDE.md, Store rules).
 */
export function SalesCard({ sales, current, rangeError }: { sales: Sales; current: PeriodQuery; rangeError?: string }) {
  const t = adminT("Dashboard");

  return (
    <section aria-labelledby="sales-title" className="rounded-xl bg-card p-4 ring-1 ring-foreground/10 sm:p-5">
      <PeriodPicker title={t("salesTitle")} titleId="sales-title" current={current} />

      {rangeError ? (
        <p role="alert" className="mt-3 rounded-lg bg-destructive/10 px-3 py-2.5 text-sm/6 text-destructive">
          {rangeError}
        </p>
      ) : null}

      <div className="mt-4 flex items-end justify-between gap-3">
        <p className="text-sm text-soft-foreground">{sales.from && sales.to ? formatDateRange(sales.from, sales.to) : null}</p>
        <p className="text-end">
          <span className="block text-sm text-soft-foreground">{t("ordersCount")}</span>
          <span className="block text-2xl/8 font-bold tabular-nums">{formatCount(sales.orders_count ?? 0)}</span>
        </p>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3">
        <Total label={t("retailTotal")} value={formatPrice(sales.retail_total ?? "0.00")} tone="bg-primary" />
        <Total label={t("wholesaleTotal")} value={formatPrice(sales.wholesale_total ?? "0.00")} tone="bg-brand" />
      </dl>
    </section>
  );
}

function Total({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <div className="rounded-lg bg-muted/50 p-3">
      <dt className="flex items-center gap-1.5 text-sm text-soft-foreground">
        <span className={cn("size-2.5 shrink-0 rounded-xs", tone)} aria-hidden />
        {label}
      </dt>
      <dd dir="ltr" className="mt-1 text-end font-latin text-2xl/8 font-bold tabular-nums">
        {value}
      </dd>
    </div>
  );
}
