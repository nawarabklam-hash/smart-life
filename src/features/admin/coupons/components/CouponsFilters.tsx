"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Search } from "lucide-react";
import { Input } from "@/components/admin/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/admin/ui/native-select";
import { useSearchBox } from "@/hooks/use-search-box";
import { couponsHref, type CouponsQuery } from "../schemas";

/**
 * Search by code and the status filter (SRS §6.9). They apply at once (owner's design, no "search"
 * button): the status on change, the search 300ms after typing stops. Still a GET form, so Enter works
 * before the JS loads. Every change goes back to page 1.
 */
export function CouponsFilters({ query }: { query: CouponsQuery }) {
  const t = useTranslations("Coupons");
  const router = useRouter();
  const search = useSearchBox({
    value: query.q ?? "",
    onSearch: (q) => router.push(couponsHref({ ...query, q: q || undefined, page: 1 })),
  });
  const status = query.is_active === undefined ? "" : query.is_active ? "1" : "0";

  return (
    <form
      action="/admin/coupons"
      onSubmit={(event) => {
        event.preventDefault();
        search.submit();
      }}
      className="flex flex-wrap gap-2"
    >
      <label className="relative min-w-0 flex-1 basis-56">
        <span className="sr-only">{t("searchLabel")}</span>
        <Search className="pointer-events-none absolute start-3 top-1/2 size-4.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input
          type="search"
          name="q"
          value={search.text}
          onChange={(event) => search.setText(event.target.value)}
          placeholder={t("searchPlaceholder")}
          enterKeyHint="search"
          className="h-10 rounded-lg bg-card ps-10"
        />
      </label>
      <label className="flex-1 basis-36 sm:flex-none">
        <span className="sr-only">{t("column.status")}</span>
        <NativeSelect
          name="is_active"
          defaultValue={status}
          onChange={(event) => {
            const value = event.target.value;
            router.push(couponsHref({ ...query, is_active: value === "" ? undefined : value === "1", page: 1 }));
          }}
          className="w-full sm:w-40 [&_select]:h-10 [&_select]:rounded-lg [&_select]:bg-card"
        >
          <NativeSelectOption value="">{t("statusAll")}</NativeSelectOption>
          <NativeSelectOption value="1">{t("active")}</NativeSelectOption>
          <NativeSelectOption value="0">{t("inactive")}</NativeSelectOption>
        </NativeSelect>
      </label>
    </form>
  );
}
