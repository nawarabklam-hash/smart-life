"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ChevronDown, Search, SlidersHorizontal, X } from "lucide-react";
import { Button, buttonVariants } from "@/components/admin/ui/button";
import { Input } from "@/components/admin/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/admin/ui/native-select";
import type { Governorate } from "@/features/locations/services";
import { cn } from "@/lib/utils";
import {
  filterKeys,
  orderStatuses,
  ordersHref,
  parseOrdersQuery,
  paymentMethods,
  priceTypes,
  type OrdersQuery,
} from "../schemas";

const fieldClass = "h-10 rounded-lg bg-background";

/**
 * Search and filters of the orders list (SRS §6.4). A plain GET form, so it works before the JS
 * loads. With JS, submitting builds a clean URL (no empty params) and resets to page 1.
 * The filters sit in a <details>: closed on phones by default, open when one is active.
 */
export function OrdersFilters({ query, governorates }: { query: OrdersQuery; governorates: Governorate[] }) {
  const t = useTranslations("Orders");
  const router = useRouter();
  const active = filterKeys.filter((key) => query[key] !== undefined).length;

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(
      [...new FormData(event.currentTarget)].map(([key, value]) => [key, typeof value === "string" ? value : ""]),
    );
    const next = parseOrdersQuery(values);
    router.push(ordersHref({ ...next, page: 1 }));
  }

  return (
    <form action="/admin/orders" onSubmit={onSubmit} className="space-y-3">
      <div className="flex gap-2">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">{t("searchLabel")}</span>
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            type="search"
            name="q"
            defaultValue={query.q}
            placeholder={t("searchPlaceholder")}
            enterKeyHint="search"
            className={cn(fieldClass, "ps-10")}
          />
        </label>
        <Button type="submit" className="h-10 rounded-lg px-4">
          {t("apply")}
        </Button>
      </div>

      <details open={active > 0} className="group rounded-xl ring-1 ring-foreground/10">
        <summary className="flex h-11 cursor-pointer list-none items-center gap-2 rounded-xl px-3 text-sm font-medium select-none hover:bg-muted/60 [&::-webkit-details-marker]:hidden">
          <SlidersHorizontal className="size-4.5 text-primary" aria-hidden />
          {t("filters")}
          {active > 0 ? (
            <span className="flex size-5 items-center justify-center rounded-full bg-primary text-[0.6875rem] font-bold text-primary-foreground">
              {active}
            </span>
          ) : null}
          <ChevronDown
            className="ms-auto size-5 text-muted-foreground transition-transform duration-200 group-open:rotate-180"
            aria-hidden
          />
        </summary>

        <div className="grid gap-3 border-t p-3 sm:grid-cols-2 lg:grid-cols-3">
          <Select label={t("filter.status")} name="status" value={query.status} any={t("any")}>
            {orderStatuses.map((status) => (
              <NativeSelectOption key={status} value={status}>
                {t(`status.${status}`)}
              </NativeSelectOption>
            ))}
          </Select>
          <Select label={t("filter.type")} name="type" value={query.type} any={t("any")}>
            {priceTypes.map((type) => (
              <NativeSelectOption key={type} value={type}>
                {t(`type.${type}`)}
              </NativeSelectOption>
            ))}
          </Select>
          <Select label={t("filter.payment_method")} name="payment_method" value={query.payment_method} any={t("any")}>
            {paymentMethods.map((method) => (
              <NativeSelectOption key={method} value={method}>
                {t(`payment.${method}`)}
              </NativeSelectOption>
            ))}
          </Select>
          <Select label={t("filter.governorate_id")} name="governorate_id" value={query.governorate_id} any={t("any")}>
            {governorates.map((governorate) => (
              <NativeSelectOption key={governorate.id} value={governorate.id}>
                {governorate.name}
              </NativeSelectOption>
            ))}
          </Select>
          <label className="grid gap-1.5 text-sm font-medium">
            {t("from")}
            <Input type="date" name="from" defaultValue={query.from} className={fieldClass} />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            {t("to")}
            <Input type="date" name="to" defaultValue={query.to} className={fieldClass} />
          </label>

          <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
            <Button type="submit" className="h-10 flex-1 rounded-lg sm:flex-none sm:px-6">
              {t("apply")}
            </Button>
            {active > 0 || query.q ? (
              <Link href="/admin/orders" className={cn(buttonVariants({ variant: "outline" }), "h-10 gap-1.5 rounded-lg px-4")}>
                <X className="size-4" aria-hidden />
                {t("clear")}
              </Link>
            ) : null}
          </div>
        </div>
      </details>
    </form>
  );
}

function Select({
  label,
  name,
  value,
  any,
  children,
}: {
  label: string;
  name: string;
  value: string | number | undefined;
  any: string;
  children: React.ReactNode;
}) {
  return (
    <label className="grid gap-1.5 text-sm font-medium">
      {label}
      <NativeSelect name={name} defaultValue={value ?? ""} className="w-full [&_select]:h-10 [&_select]:bg-background">
        <NativeSelectOption value="">{any}</NativeSelectOption>
        {children}
      </NativeSelect>
    </label>
  );
}
