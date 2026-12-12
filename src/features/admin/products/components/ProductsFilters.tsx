"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Search, X } from "lucide-react";
import { Choices, FilterChip } from "@/components/admin/FilterChip";
import { Input } from "@/components/admin/ui/input";
import { BarcodeScanButton } from "./BarcodeScanButton";
import { productsHref, type AdminBrand, type AdminCategory, type ProductsQuery } from "../schemas";

/**
 * Search (name, model or barcode, typed or scanned with the camera) and one chip per filter:
 * category, brand, availability (SRS §6.5). Visibility, "awaiting pricing" and "missing a publish
 * condition" are the tabs above. Every change goes back to page 1; the search is a plain GET form
 * that keeps the tab and the chips, so it works before the JS loads.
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
  const go = (change: Partial<ProductsQuery>) => router.push(productsHref({ ...query, ...change, page: 1 }));

  const categoryOptions = categories.flatMap((top) => [
    { value: top.id ?? 0, label: top.name_ar ?? "" },
    ...(top.children ?? []).map((child) => ({ value: child.id ?? 0, label: `— ${child.name_ar ?? ""}` })),
  ]);
  const category = categoryOptions.find((option) => option.value === query.category_id)?.label.replace(/^— /, "");
  const brand = brands.find((item) => item.id === query.brand_id)?.name_ar ?? undefined;
  const availability = query.is_available === undefined ? undefined : query.is_available ? "available" : "unavailable";
  const chipsSet = query.category_id !== undefined || query.brand_id !== undefined || query.is_available !== undefined;
  // "Clear" keeps the tab: only the search and the chips are reset.
  const tabOnly = { is_visible: query.is_visible, pending_pricing: query.pending_pricing, incomplete: query.incomplete };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <form
        action="/admin/products"
        onSubmit={(event) => {
          event.preventDefault();
          const q = String(new FormData(event.currentTarget).get("q") ?? "").trim();
          go({ q: q || undefined });
        }}
        className="relative min-w-0 flex-1 basis-full sm:basis-64"
      >
        {Object.entries(query).map(([key, value]) =>
          key === "q" || key === "page" || value === undefined ? null : (
            <input key={key} type="hidden" name={key} value={typeof value === "boolean" ? (value ? "1" : "0") : String(value)} />
          ),
        )}
        <label className="block">
          <span className="sr-only">{t("searchLabel")}</span>
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            type="search"
            name="q"
            defaultValue={query.q}
            placeholder={t("searchPlaceholder")}
            enterKeyHint="search"
            className="h-10 rounded-lg bg-background ps-10 pe-12"
          />
        </label>
        {/* The camera scan sits inside the search box, at its end. */}
        <BarcodeScanButton
          label={tScan("search")}
          onDetected={(code) => go({ q: code })}
          className="absolute end-1 top-1/2 size-8 -translate-y-1/2 border-0 bg-transparent text-primary shadow-none hover:bg-primary/5"
        />
      </form>

      <FilterChip label={t("filter.category")} value={category}>
        {(close) => (
          <Choices
            current={query.category_id}
            options={categoryOptions}
            any={t("filter.categoryAll")}
            onPick={(value) => {
              close();
              go({ category_id: value });
            }}
          />
        )}
      </FilterChip>

      <FilterChip label={t("filter.brand")} value={brand}>
        {(close) => (
          <Choices
            current={query.brand_id}
            options={brands.map((item) => ({ value: item.id ?? 0, label: item.name_ar ?? "" }))}
            any={t("filter.brandAll")}
            onPick={(value) => {
              close();
              go({ brand_id: value });
            }}
          />
        )}
      </FilterChip>

      <FilterChip label={t("filter.availability")} value={availability ? t(`filter.${availability}`) : undefined}>
        {(close) => (
          <Choices
            current={availability}
            options={[
              { value: "available" as const, label: t("filter.available") },
              { value: "unavailable" as const, label: t("filter.unavailable") },
            ]}
            any={t("filter.availabilityAll")}
            onPick={(value) => {
              close();
              go({ is_available: value === undefined ? undefined : value === "available" });
            }}
          />
        )}
      </FilterChip>

      {chipsSet || query.q ? (
        <Link
          href={productsHref(tabOnly)}
          className="flex h-10 items-center gap-1 rounded-full px-3 text-sm font-medium text-primary hover:bg-primary/5"
        >
          <X className="size-4" aria-hidden />
          {t("clear")}
        </Link>
      ) : null}
    </div>
  );
}
