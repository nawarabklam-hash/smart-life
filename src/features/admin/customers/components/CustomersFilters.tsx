"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Search } from "lucide-react";
import { Input } from "@/components/admin/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/admin/ui/native-select";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { cn } from "@/lib/utils";
import {
  DEFAULT_CUSTOMER_SORT,
  accountStatuses,
  customerSorts,
  customersHref,
  customerTypes,
  type CustomerSort,
  type CustomersQuery,
} from "../schemas";

const selectClass = "w-full sm:w-40 [&_select]:h-10 [&_select]:rounded-lg [&_select]:bg-card";

/**
 * Search by name, email or phone, and the type and status filters (SRS §6.7). They apply at once
 * (owner's request, no "apply" button): a menu on change, the search after a short pause. Still a GET
 * form, so Enter works before the JS loads. Every change goes back to page 1.
 */
export function CustomersFilters({ query }: { query: CustomersQuery }) {
  const t = useTranslations("Customers");
  const router = useRouter();
  const [text, setText] = useState(query.q ?? "");
  const q = useDebouncedValue(text.trim(), 400);
  const first = useRef(true);

  const go = (change: Partial<CustomersQuery>) => router.push(customersHref({ ...query, ...change, page: 1 }));

  // The search runs once typing pauses (not on the first render, which already shows the URL's search).
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (q !== (query.q ?? "")) router.push(customersHref({ ...query, q: q || undefined, page: 1 }));
  }, [q, query, router]);

  return (
    <form
      action="/admin/customers"
      onSubmit={(event) => {
        event.preventDefault();
        go({ q: text.trim() || undefined });
      }}
      className="flex flex-wrap gap-2"
    >
      <label className="relative min-w-0 flex-1 basis-full sm:basis-56">
        <span className="sr-only">{t("searchLabel")}</span>
        <Search className="pointer-events-none absolute start-3 top-1/2 size-4.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input
          type="search"
          name="q"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={t("searchPlaceholder")}
          enterKeyHint="search"
          className={cn("h-10 rounded-lg bg-card ps-10")}
        />
      </label>
      <label className="min-w-0 flex-1 sm:flex-none">
        <span className="sr-only">{t("column.type")}</span>
        <NativeSelect
          name="type"
          defaultValue={query.type ?? ""}
          onChange={(event) => go({ type: (event.target.value || undefined) as CustomersQuery["type"] })}
          className={selectClass}
        >
          <NativeSelectOption value="">{t("typeAll")}</NativeSelectOption>
          {customerTypes.map((type) => (
            <NativeSelectOption key={type} value={type}>
              {t(`type.${type}`)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </label>
      <label className="min-w-0 flex-1 sm:flex-none">
        <span className="sr-only">{t("column.status")}</span>
        <NativeSelect
          name="status"
          defaultValue={query.status ?? ""}
          onChange={(event) => go({ status: (event.target.value || undefined) as CustomersQuery["status"] })}
          className={selectClass}
        >
          <NativeSelectOption value="">{t("statusAll")}</NativeSelectOption>
          {accountStatuses.map((status) => (
            <NativeSelectOption key={status} value={status}>
              {t(`status.${status}`)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </label>
      {/* Phones and tablets have no column headers to click: the same server sort as a menu. */}
      <label className="min-w-0 flex-1 basis-full sm:flex-none sm:basis-auto lg:hidden">
        <span className="sr-only">{t("sortLabel")}</span>
        <NativeSelect
          name="sort"
          defaultValue={query.sort ?? DEFAULT_CUSTOMER_SORT}
          onChange={(event) => go({ sort: event.target.value as CustomerSort })}
          className={selectClass}
        >
          {customerSorts.map((sort) => (
            <NativeSelectOption key={sort} value={sort}>
              {t(`sort.${sort}`)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </label>
      {/* Kept when the form is sent without JS (Enter before the page is ready). */}
      {query.from ? <input type="hidden" name="from" value={query.from} /> : null}
      {query.to ? <input type="hidden" name="to" value={query.to} /> : null}
    </form>
  );
}
