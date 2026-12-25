import { Suspense } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { StatCard } from "@/components/admin/StatCard";
import { adminT } from "@/features/admin/i18n";
import { formatDateRange, formatPrice, formatSyp } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { PeriodQuery } from "../schemas";
import type { Dashboard } from "../services";
import { PeriodPicker } from "./PeriodPicker";

type Sales = NonNullable<Dashboard["sales"]>;

/** Orders of the period now delivered, and the same for the period before (null: no previous range). */
export type DeliveredCounts = { now: number; before: number | null };

/**
 * The top of the owner's home (owner's design, REQ8): the period, then the figures, every amount from
 * the server (total, retail, wholesale, average, the same in pounds, and the period before):
 * - a navy card with the total big, its pounds, and retail and wholesale under it;
 * - orders and delivered orders, each with its change against the period before (owner's choice:
 *   no average card and no daily chart, the earlier layout around the new navy card).
 * The change in percent is worked out here from the two figures the server sends, as the contract
 * asks (REQ8); no amount is computed or rounded here.
 */
export function SalesOverview({
  sales,
  current,
  rangeError,
  delivered,
}: {
  sales: Sales;
  current: PeriodQuery;
  rangeError?: string;
  /** Comes from two more calls: the other figures do not wait for it. Null: it could not be read. */
  delivered: Promise<DeliveredCounts | null>;
}) {
  const t = adminT("Dashboard");
  const previous = sales.previous;
  const pounds = (value: string | null | undefined) => {
    const syp = formatSyp(value);
    return syp ? t("syp", { amount: syp }) : null;
  };

  return (
    <section aria-labelledby="sales-title" className="space-y-3">
      <PeriodPicker title={t("overviewTitle")} titleId="sales-title" current={current} />
      {rangeError ? (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm/6 text-destructive">
          {rangeError}
        </p>
      ) : null}

      <div className="stagger grid items-start gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {/* The highlighted card: navy fill, light text (9:1 and more). */}
        <div className="grid content-between gap-4 rounded-xl bg-navy p-5 text-white sm:col-span-2">
          <div className="grid gap-0.5">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-sm font-medium text-nav-text">{t("salesTitle")}</p>
              {sales.from && sales.to ? <p className="text-[0.8125rem] text-nav-text">{formatDateRange(sales.from, sales.to)}</p> : null}
            </div>
            {previous ? (
              <p className="text-[0.8125rem] text-nav-label">{t("comparedTo", { range: formatDateRange(previous.from, previous.to) })}</p>
            ) : null}
          </div>
          <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
            <div>
              <p dir="ltr" className="text-end font-latin text-[2.5rem]/[1.1] font-bold tabular-nums">
                {formatPrice(sales.total ?? "0.00")}
              </p>
              {pounds(sales.total_syp) ? <p className="mt-1 text-sm text-nav-text tabular-nums">{pounds(sales.total_syp)}</p> : null}
            </div>
            {previous ? <Change now={sales.total ?? "0"} before={previous.total} dark /> : null}
          </div>
          <div className="grid grid-cols-2 gap-3 border-t border-navy-line pt-3">
            <Part label={t("retailTotal")} value={sales.retail_total ?? "0.00"} pounds={pounds(sales.retail_total_syp)} />
            <Part label={t("wholesaleTotal")} value={sales.wholesale_total ?? "0.00"} pounds={pounds(sales.wholesale_total_syp)} />
          </div>
        </div>
        <StatCard
          label={t("ordersCount")}
          value={sales.orders_count ?? 0}
          hint={previous ? <Change now={sales.orders_count ?? 0} before={previous.orders_count} /> : undefined}
        />
        <Suspense fallback={<StatCard label={t("delivered")} value={0} money="…" hint={previous ? "…" : undefined} />}>
          <DeliveredCard label={t("delivered")} counts={delivered} />
        </Suspense>
      </div>
    </section>
  );
}

/** The delivered orders, once their counts arrive. "—" when they could not be read: never a made-up number. */
async function DeliveredCard({ label, counts }: { label: string; counts: Promise<DeliveredCounts | null> }) {
  const delivered = await counts;
  if (!delivered) return <StatCard label={label} value={0} money="—" />;
  const { now, before } = delivered;
  return <StatCard label={label} value={now} hint={before === null ? undefined : <Change now={now} before={before} />} />;
}

/** Retail or wholesale under the total: label 13px, amount 20px/600, its pounds under it. */
function Part({ label, value, pounds }: { label: string; value: string; pounds: string | null }) {
  return (
    <div>
      <p className="text-[0.8125rem] text-nav-label">{label}</p>
      <p dir="ltr" className="text-end font-latin text-xl/7 font-semibold tabular-nums">
        {formatPrice(value)}
      </p>
      {pounds ? <p className="text-end text-[0.8125rem] text-nav-text tabular-nums">{pounds}</p> : null}
    </div>
  );
}

/**
 * Up or down against the period before, in percent of the two figures the server sent (counts, or
 * amounts as strings). Nothing to compare when the period before was zero: "جديد".
 */
function Change({ now, before, dark = false }: { now: number | string; before: number | string; dark?: boolean }) {
  const t = adminT("Dashboard");
  const a = Number(now);
  const b = Number(before);
  if (!Number.isFinite(a) || !Number.isFinite(b) || b === 0) {
    return <span className={dark ? "text-[0.8125rem] text-nav-label" : undefined}>{t("noComparison")}</span>;
  }
  const percent = Math.round(((a - b) / b) * 100);
  const up = percent >= 0;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[0.8125rem] font-semibold",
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
