"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ChevronLeft } from "lucide-react";
import { createColumnHelper, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { DataTable } from "@/components/admin/DataTable";
import { formatCouponDiscount, formatDate, formatPrice } from "@/lib/format";
import type { Coupon } from "../schemas";
import { CouponActiveSwitch, CouponCode, CouponTimingBadge, CouponUses } from "./CouponBits";

const column = createColumnHelper<Coupon>();
const couponHref = (id: number) => `/admin/coupons/${id}`;

/** The discount: "10%" or "$5.00" (REQ13 7). */
function Discount({ coupon }: { coupon: Coupon }) {
  return (
    <span dir="ltr" className="font-latin font-semibold tabular-nums">
      {formatCouponDiscount(coupon)}
    </span>
  );
}

/** What the coupon took off confirmed orders so far (REQ13 5). */
function DiscountTotal({ coupon }: { coupon: Coupon }) {
  return (
    <span dir="ltr" className="font-latin tabular-nums">
      {formatPrice(coupon.discount_total)}
    </span>
  );
}

/** Scope and period as short texts, shared by the table and the cards. */
function useSummary() {
  const t = useTranslations("Coupons");
  return {
    scope: (coupon: Coupon) => (coupon.scope === "category" ? (coupon.category?.name_ar ?? t("scopeCategory")) : t("scopeAll")),
    period: (coupon: Coupon) => {
      const from = coupon.starts_at ? formatDate(coupon.starts_at) : null;
      const to = coupon.ends_at ? formatDate(coupon.ends_at) : null;
      if (from && to) return t("period.range", { from, to });
      if (from) return t("period.from", { date: from });
      if (to) return t("period.to", { date: to });
      return t("period.none");
    },
  };
}

/**
 * The coupons list (SRS §6.9), owner's design: code with a copy button, the discount, scope, period,
 * uses with a thin bar, what it took off so far, and the status as a switch with "ended" / "starts on" badges. A table from
 * `md`, cards below; both read the same TanStack Table rows (TD §8.3). The row opens the coupon.
 * `now`: when the page was made, so server and browser agree on the badges.
 */
export function CouponsTable({ coupons, now }: { coupons: Coupon[]; now: string }) {
  "use no memo";
  const t = useTranslations("Coupons");
  const router = useRouter();
  const summary = useSummary();

  const columns = [
    column.accessor("code", {
      header: t("column.code"),
      cell: (c) => (
        <span className="flex items-center">
          <Link href={couponHref(c.row.original.id)} className="sr-only focus:not-sr-only">
            {c.getValue()}
          </Link>
          <CouponCode code={c.getValue() ?? ""} className="text-[0.8125rem]" />
        </span>
      ),
    }),
    column.display({ id: "discount", header: t("column.pct"), cell: (c) => <Discount coupon={c.row.original} /> }),
    column.display({ id: "scope", header: t("column.scope"), cell: (c) => summary.scope(c.row.original) }),
    column.display({ id: "period", header: t("column.period"), cell: (c) => summary.period(c.row.original) }),
    column.display({ id: "uses", header: t("column.uses"), cell: (c) => <CouponUses coupon={c.row.original} /> }),
    column.display({ id: "discountTotal", header: t("column.discountTotal"), cell: (c) => <DiscountTotal coupon={c.row.original} /> }),
    column.display({
      id: "status",
      header: t("column.status"),
      cell: (c) => (
        <span className="flex flex-wrap items-center gap-2">
          <CouponActiveSwitch coupon={c.row.original} />
          <CouponTimingBadge coupon={c.row.original} now={now} />
        </span>
      ),
    }),
  ];

  // eslint-disable-next-line react-hooks/incompatible-library -- known and handled by "use no memo" above.
  const table = useReactTable({ data: coupons, columns, getCoreRowModel: getCoreRowModel(), getRowId: (row) => String(row.id) });

  return (
    <>
      <div className="hidden md:block">
        <DataTable table={table} onRowClick={(coupon) => router.push(couponHref(coupon.id))} />
      </div>

      <ul className="grid gap-3 md:hidden">
        {table.getRowModel().rows.map(({ original: coupon }) => (
          <li key={coupon.id} className="relative rounded-xl border border-line bg-card p-4 transition-colors duration-200 hover:bg-row-hover">
            {/* The whole card opens the coupon; the copy button and the switch sit above that layer. */}
            <Link
              href={couponHref(coupon.id)}
              aria-label={coupon.code}
              className="absolute inset-0 rounded-xl focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            />
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-3">
                <CouponCode code={coupon.code ?? ""} className="text-[0.8125rem]" />
                <span className="text-[0.9375rem]">
                  <Discount coupon={coupon} />
                </span>
              </span>
              <ChevronLeft className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            </div>
            <dl className="mt-3 grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 border-t border-line pt-3 text-sm">
              <dt className="text-soft-foreground">{t("column.scope")}</dt>
              <dd>{summary.scope(coupon)}</dd>
              <dt className="text-soft-foreground">{t("column.period")}</dt>
              <dd>{summary.period(coupon)}</dd>
              <dt className="text-soft-foreground">{t("column.uses")}</dt>
              <dd>
                <CouponUses coupon={coupon} />
              </dd>
              <dt className="text-soft-foreground">{t("column.discountTotal")}</dt>
              <dd>
                <DiscountTotal coupon={coupon} />
              </dd>
              <dt className="text-soft-foreground">{t("column.status")}</dt>
              <dd className="flex flex-wrap items-center gap-2">
                <CouponActiveSwitch coupon={coupon} />
                <CouponTimingBadge coupon={coupon} now={now} />
              </dd>
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}
