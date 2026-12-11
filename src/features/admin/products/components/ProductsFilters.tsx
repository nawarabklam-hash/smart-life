"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Search } from "lucide-react";
import { Button } from "@/components/admin/ui/button";
import { Checkbox } from "@/components/admin/ui/checkbox";
import { Input } from "@/components/admin/ui/input";
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@/components/admin/ui/native-select";
import { cn } from "@/lib/utils";
import { BarcodeScanButton } from "./BarcodeScanButton";
import { parseProductsQuery, productsHref, type AdminBrand, type AdminCategory, type ProductsQuery } from "../schemas";

const fieldClass = "h-10 rounded-lg bg-background";
const selectClass = "w-full [&_select]:h-10 [&_select]:rounded-lg [&_select]:bg-background";
const flag = (value: boolean | undefined) => (value === undefined ? "" : value ? "1" : "0");

/**
 * Search (name, model or barcode, typed or scanned with the camera) and the filters of SRS §6.5: category, brand, visibility,
 * availability, "awaiting pricing" and "missing a publish condition". A plain GET form, so it works
 * before the JS loads. With JS, submitting builds a clean URL and goes back to page 1.
 */
export function ProductsFilters({
  query,
  categories,
  brands,
}: {
  query: ProductsQuery;
  categories: AdminCategory[];
  brands: AdminBrand[];
}) {
  const t = useTranslations("Products");
  const tScan = useTranslations("Products.scan");
  const router = useRouter();

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(
      [...new FormData(event.currentTarget)].map(([key, value]) => [key, typeof value === "string" ? value : ""]),
    );
    router.push(productsHref({ ...parseProductsQuery(values), page: 1 }));
  }

  const select = (name: string, label: string, value: string, options: [string, string][]) => (
    <label className="min-w-0">
      <span className="sr-only">{label}</span>
      <NativeSelect name={name} defaultValue={value} className={selectClass}>
        {options.map(([optionValue, text]) => (
          <NativeSelectOption key={optionValue} value={optionValue}>
            {text}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </label>
  );

  const check = (name: "pending_pricing" | "incomplete", label: string) => (
    <label className="flex h-10 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm ring-1 ring-foreground/10 has-data-checked:bg-primary/5 has-data-checked:ring-primary/40">
      <Checkbox name={name} value="1" defaultChecked={query[name] === true} />
      {label}
    </label>
  );

  return (
    <form action="/admin/products" onSubmit={onSubmit} className="grid gap-2">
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
        <BarcodeScanButton
          label={tScan("search")}
          onDetected={(code) => router.push(productsHref({ ...query, q: code, page: 1 }))}
        />
        <Button type="submit" className="h-10 rounded-lg px-4">
          {t("apply")}
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <label className="min-w-0">
          <span className="sr-only">{t("filter.category")}</span>
          <NativeSelect name="category_id" defaultValue={query.category_id ? String(query.category_id) : ""} className={selectClass}>
            <NativeSelectOption value="">{t("filter.categoryAll")}</NativeSelectOption>
            {categories.map((top) =>
              top.children?.length ? (
                <NativeSelectOptGroup key={top.id} label={top.name_ar ?? ""}>
                  <NativeSelectOption value={String(top.id)}>{top.name_ar}</NativeSelectOption>
                  {top.children.map((child) => (
                    <NativeSelectOption key={child.id} value={String(child.id)}>
                      {child.name_ar}
                    </NativeSelectOption>
                  ))}
                </NativeSelectOptGroup>
              ) : (
                <NativeSelectOption key={top.id} value={String(top.id)}>
                  {top.name_ar}
                </NativeSelectOption>
              ),
            )}
          </NativeSelect>
        </label>
        {select("brand_id", t("filter.brand"), query.brand_id ? String(query.brand_id) : "", [
          ["", t("filter.brandAll")],
          ...brands.map((brand): [string, string] => [String(brand.id), brand.name_ar ?? ""]),
        ])}
        {select("is_visible", t("filter.visibility"), flag(query.is_visible), [
          ["", t("filter.visibilityAll")],
          ["1", t("filter.visible")],
          ["0", t("filter.hidden")],
        ])}
        {select("is_available", t("filter.availability"), flag(query.is_available), [
          ["", t("filter.availabilityAll")],
          ["1", t("filter.available")],
          ["0", t("filter.unavailable")],
        ])}
      </div>
      <div className="flex flex-wrap gap-2">
        {check("pending_pricing", t("filter.pendingPricing"))}
        {check("incomplete", t("filter.incomplete"))}
      </div>
    </form>
  );
}
