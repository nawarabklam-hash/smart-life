"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Search } from "lucide-react";
import { Button } from "@/components/admin/ui/button";
import { Input } from "@/components/admin/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/admin/ui/native-select";
import { cn } from "@/lib/utils";
import { couponsHref, parseCouponsQuery, type CouponsQuery } from "../schemas";

const fieldClass = "h-10 rounded-lg bg-background";

/**
 * Search by code and the status filter (SRS §6.9). A plain GET form, so it works before the JS
 * loads. With JS, submitting builds a clean URL and goes back to page 1.
 */
export function CouponsFilters({ query }: { query: CouponsQuery }) {
  const t = useTranslations("Coupons");
  const router = useRouter();
  const status = query.is_active === undefined ? "" : query.is_active ? "1" : "0";

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(
      [...new FormData(event.currentTarget)].map(([key, value]) => [key, typeof value === "string" ? value : ""]),
    );
    router.push(couponsHref({ ...parseCouponsQuery(values), page: 1 }));
  }

  return (
    <form action="/admin/coupons" onSubmit={onSubmit} className="flex flex-wrap gap-2">
      <label className="relative min-w-0 flex-1 basis-56">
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
      <label className="flex-1 basis-36 sm:flex-none">
        <span className="sr-only">{t("column.status")}</span>
        <NativeSelect name="is_active" defaultValue={status} className="w-full sm:w-40 [&_select]:h-10 [&_select]:rounded-lg [&_select]:bg-background">
          <NativeSelectOption value="">{t("statusAll")}</NativeSelectOption>
          <NativeSelectOption value="1">{t("active")}</NativeSelectOption>
          <NativeSelectOption value="0">{t("inactive")}</NativeSelectOption>
        </NativeSelect>
      </label>
      <Button type="submit" className="h-10 rounded-lg px-4">
        {t("apply")}
      </Button>
    </form>
  );
}
