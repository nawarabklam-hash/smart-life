import Form from "next/form";
import Link from "next/link";
import { CalendarDays, X } from "lucide-react";
import { buttonVariants } from "@/components/admin/ui/button";
import { Input } from "@/components/admin/ui/input";
import { adminT } from "@/features/admin/i18n";
import { formatCount, formatDateRange, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { periods, type PeriodQuery } from "../schemas";
import type { Dashboard } from "../services";

type Sales = NonNullable<Dashboard["sales"]>;

/**
 * Owner-only sales for the period (SRS §6.2): today, this week, this month (default) or a custom
 * range, all in the URL so it works without client JS. Shows the order count and the retail and
 * wholesale totals each as sent: the contract has no combined total, and prices are never added up
 * on the client (CLAUDE.md, Store rules).
 */
export function SalesCard({ sales, current, rangeError }: { sales: Sales; current: PeriodQuery; rangeError?: string }) {
  const t = adminT("Dashboard");
  const custom = current.period === "custom";

  return (
    <section aria-labelledby="sales-title" className="rounded-xl bg-card p-4 ring-1 ring-foreground/10 sm:p-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="sales-title" className="text-lg/7 font-semibold">
          {t("salesTitle")}
        </h2>
        <nav aria-label={t("periodLabel")} className="flex items-center gap-1 rounded-lg bg-muted p-1">
          {periods
            .filter((period) => period !== "custom")
            .map((period) => {
              const active = current.period === period;
              return (
                <Link
                  key={period}
                  href={period === "month" ? "/admin" : `/admin?period=${period}`}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-sm font-medium transition-colors duration-200",
                    active ? "bg-primary text-primary-foreground shadow-sm" : "text-soft-foreground hover:bg-background hover:text-foreground",
                  )}
                >
                  {t(`period.${period}`)}
                </Link>
              );
            })}
          <a
            href="#custom-range"
            aria-label={t("period.custom")}
            title={t("period.custom")}
            aria-current={custom ? "page" : undefined}
            className={cn(
              "flex size-8 items-center justify-center rounded-md transition-colors duration-200",
              custom ? "bg-primary text-primary-foreground shadow-sm" : "text-soft-foreground hover:bg-background hover:text-foreground",
            )}
          >
            <CalendarDays className="size-4" aria-hidden />
          </a>
        </nav>
      </header>

      {/*
        The custom range: shown while chosen, or when the calendar button points here (#custom-range).
        The X closes it: back to the default month when the range was in use, else the same period without the hash.
      */}
      <div id="custom-range" className={cn("mt-3 rounded-lg bg-muted/60 p-2 target:block", custom ? "block" : "hidden")}>
        <div className="mb-2 flex items-center justify-between gap-2 ps-1">
          <p className="text-sm font-medium">{t("period.custom")}</p>
          <Link
            href={custom || current.period === "month" ? "/admin" : `/admin?period=${current.period}`}
            aria-label={t("closeRange")}
            title={t("closeRange")}
            className="flex size-8 items-center justify-center rounded-md text-soft-foreground transition-colors duration-200 hover:bg-background hover:text-foreground"
          >
            <X className="size-4.5" aria-hidden />
          </Link>
        </div>
        <Form action="/admin" className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <input type="hidden" name="period" value="custom" />
          <DateField label={t("from")} name="from" defaultValue={custom ? current.from : undefined} />
          <DateField label={t("to")} name="to" defaultValue={custom ? current.to : undefined} />
          <button type="submit" className={cn(buttonVariants(), "col-span-2 h-10 rounded-lg px-4 sm:col-span-1")}>
            {t("apply")}
          </button>
        </Form>
      </div>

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

/** A date input with its label inside the same pill, so label and field never drift apart. */
function DateField({ label, name, defaultValue }: { label: string; name: string; defaultValue?: string }) {
  return (
    <label className="flex h-10 min-w-0 items-center gap-2 rounded-lg bg-background ps-3 pe-1 text-sm font-medium ring-1 ring-foreground/10 focus-within:ring-3 focus-within:ring-ring/50">
      {label}
      <Input
        type="date"
        name={name}
        required
        defaultValue={defaultValue}
        className="h-8 min-w-0 flex-1 border-0 bg-transparent px-1 focus-visible:ring-0"
      />
    </label>
  );
}
