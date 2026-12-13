"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { CalendarDays, Search, X } from "lucide-react";
import { Choices, FilterChip as Chip } from "@/components/admin/FilterChip";
import { Button } from "@/components/admin/ui/button";
import { Input } from "@/components/admin/ui/input";
import type { Governorate } from "@/features/locations/services";
import { formatDate } from "@/lib/format";
import { filterKeys, ordersHref, paymentMethods, priceTypes, type OrdersQuery } from "../schemas";

/**
 * Search, then one chip per filter (governorate, payment, type, date) that opens its choices; the
 * status is the tab above. A chip with a value is filled and says the value. Everything lives in the
 * URL with the API's own names, and every change goes back to page 1. The search is a plain GET form
 * (works before the JS loads) that keeps the status and filters.
 */
export function OrdersFilters({ query, governorates }: { query: OrdersQuery; governorates: Governorate[] }) {
  const t = useTranslations("Orders");
  const router = useRouter();
  const go = (change: Partial<OrdersQuery>) => router.push(ordersHref({ ...query, ...change, page: 1 }));
  const active = filterKeys.some((key) => key !== "status" && query[key] !== undefined);
  const governorate = governorates.find((item) => item.id === query.governorate_id);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <form
        action="/admin/orders"
        onSubmit={(event) => {
          event.preventDefault();
          const q = String(new FormData(event.currentTarget).get("q") ?? "").trim();
          go({ q: q || undefined });
        }}
        className="relative min-w-0 flex-1 basis-full sm:basis-64"
      >
        {/* Without JS the form still keeps the tab and the filters. */}
        {Object.entries(query).map(([key, value]) =>
          key === "q" || key === "page" || key === "status" || value === undefined ? null : (
            <input key={key} type="hidden" name={key} value={String(value)} />
          ),
        )}
        {query.status?.map((status) => <input key={status} type="hidden" name="status[]" value={status} />)}
        <label className="block">
          <span className="sr-only">{t("searchLabel")}</span>
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            type="search"
            name="q"
            defaultValue={query.q}
            placeholder={t("searchPlaceholder")}
            enterKeyHint="search"
            className="h-10 rounded-lg bg-background ps-10"
          />
        </label>
      </form>

      <Chip label={t("filter.governorate_id")} value={governorate?.name}>
        {(close) => (
          <Choices
            current={query.governorate_id}
            options={governorates.map((item) => ({ value: item.id, label: item.name }))}
            any={t("any")}
            onPick={(value) => {
              close();
              go({ governorate_id: value });
            }}
          />
        )}
      </Chip>

      <Chip label={t("filter.payment_method")} value={query.payment_method ? t(`payment.${query.payment_method}`) : undefined}>
        {(close) => (
          <Choices
            current={query.payment_method}
            options={paymentMethods.map((value) => ({ value, label: t(`payment.${value}`) }))}
            any={t("any")}
            onPick={(value) => {
              close();
              go({ payment_method: value });
            }}
          />
        )}
      </Chip>

      <Chip label={t("filter.type")} value={query.type ? t(`type.${query.type}`) : undefined}>
        {(close) => (
          <Choices
            current={query.type}
            options={priceTypes.map((value) => ({ value, label: t(`type.${value}`) }))}
            any={t("any")}
            onPick={(value) => {
              close();
              go({ type: value });
            }}
          />
        )}
      </Chip>

      <Chip
        label={t("filter.date")}
        icon={<CalendarDays className="size-4" aria-hidden />}
        value={query.from || query.to ? [query.from && formatDate(query.from), query.to && formatDate(query.to)].filter(Boolean).join(" – ") : undefined}
      >
        {(close) => (
          <form
            className="grid gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              const value = (key: string) => String(data.get(key) ?? "") || undefined;
              close();
              go({ from: value("from"), to: value("to") });
            }}
          >
            <label className="grid gap-1 text-sm font-medium">
              {t("from")}
              <Input type="date" name="from" defaultValue={query.from} className="h-10 rounded-lg" />
            </label>
            <label className="grid gap-1 text-sm font-medium">
              {t("to")}
              <Input type="date" name="to" defaultValue={query.to} className="h-10 rounded-lg" />
            </label>
            <div className="flex gap-2">
              <Button type="submit" className="h-10 flex-1 rounded-lg">
                {t("apply")}
              </Button>
              {query.from || query.to ? (
                <Button
                  type="button"
                  variant="outline"
                  className="h-10 rounded-lg"
                  onClick={() => {
                    close();
                    go({ from: undefined, to: undefined });
                  }}
                >
                  {t("any")}
                </Button>
              ) : null}
            </div>
          </form>
        )}
      </Chip>

      {active || query.q ? (
        <Link
          href={ordersHref({ status: query.status })}
          className="flex h-10 items-center gap-1 rounded-full px-3 text-sm font-medium text-primary hover:bg-primary/5"
        >
          <X className="size-4" aria-hidden />
          {t("clear")}
        </Link>
      ) : null}
    </div>
  );
}
