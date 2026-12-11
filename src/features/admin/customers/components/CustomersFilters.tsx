"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Search } from "lucide-react";
import { Button } from "@/components/admin/ui/button";
import { Input } from "@/components/admin/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/admin/ui/native-select";
import { cn } from "@/lib/utils";
import { accountStatuses, customersHref, customerTypes, parseCustomersQuery, type CustomersQuery } from "../schemas";

const fieldClass = "h-10 rounded-lg bg-background";
const selectClass = "w-full sm:w-40 [&_select]:h-10 [&_select]:rounded-lg [&_select]:bg-background";

/**
 * Search by name, email or phone, and the type and status filters (SRS §6.7). A plain GET form, so
 * it works before the JS loads. With JS, submitting builds a clean URL and goes back to page 1.
 */
export function CustomersFilters({ query }: { query: CustomersQuery }) {
  const t = useTranslations("Customers");
  const router = useRouter();

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(
      [...new FormData(event.currentTarget)].map(([key, value]) => [key, typeof value === "string" ? value : ""]),
    );
    router.push(customersHref({ ...parseCustomersQuery(values), page: 1 }));
  }

  return (
    <form action="/admin/customers" onSubmit={onSubmit} className="flex flex-wrap gap-2">
      <label className="relative min-w-0 flex-1 basis-full sm:basis-56">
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
      <label className="min-w-0 flex-1 sm:flex-none">
        <span className="sr-only">{t("column.type")}</span>
        <NativeSelect name="type" defaultValue={query.type ?? ""} className={selectClass}>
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
        <NativeSelect name="status" defaultValue={query.status ?? ""} className={selectClass}>
          <NativeSelectOption value="">{t("statusAll")}</NativeSelectOption>
          {accountStatuses.map((status) => (
            <NativeSelectOption key={status} value={status}>
              {t(`status.${status}`)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </label>
      <Button type="submit" className="h-10 rounded-lg px-4">
        {t("apply")}
      </Button>
    </form>
  );
}
