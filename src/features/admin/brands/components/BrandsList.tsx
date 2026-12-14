"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ChevronLeft, EyeOff } from "lucide-react";
import { SortableList } from "@/components/admin/SortableList";
import { ApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import { useSortBrands } from "../hooks";
import { brandProductsHref, englishMissing, type AdminBrand } from "../schemas";
import { BrandLogo } from "./BrandLogo";

const chip = "inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2 text-xs font-semibold whitespace-nowrap";

/**
 * The brands with their logos and product counts (SRS §6.6, owner's design), sorted by dragging the
 * handle. The name covers the whole line as the link to the brand; the products count is its own link
 * to the products list filtered on the brand. The new order shows at once and is saved; if saving
 * fails, the old order comes back.
 */
export function BrandsList({ brands }: { brands: AdminBrand[] }) {
  const t = useTranslations("Brands");
  const router = useRouter();
  const sort = useSortBrands();
  const [error, setError] = useState<string | undefined>();

  // A local copy, so a drop shows at once; it follows the server's list again after a refresh.
  const [items, setItems] = useState(brands);
  const [source, setSource] = useState(brands);
  if (source !== brands) {
    setSource(brands);
    setItems(brands);
  }

  function reorder(ids: number[]) {
    const before = items;
    setItems(ids.map((id) => items.find((b) => b.id === id)).filter((b) => b !== undefined));
    setError(undefined);
    sort.mutate(ids, {
      onError: (failure) => {
        setItems(before);
        const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
        setError(apiError.message || t("sortError"));
        if (apiError.status === 401) router.refresh();
      },
    });
  }

  return (
    <div className="space-y-3">
      {error ? (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm/6 text-destructive">
          {error}
        </p>
      ) : null}
      <SortableList
        items={items}
        onReorder={reorder}
        className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-card"
        itemClassName="flex items-stretch bg-card"
        renderItem={(brand, handle) => {
          const count = brand.products_count ?? 0;
          return (
            <>
              {handle}
              <div className="relative flex min-h-16 min-w-0 flex-1 items-center gap-3 py-2.5 pe-3 transition-colors duration-200 hover:bg-row-hover">
                <BrandLogo logo={brand.logo} name={brand.name_en?.trim() || (brand.name_ar ?? "")} />

                {/* Phone: badges and count under the names. Wider: one line. */}
                <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
                  <span className="min-w-0 sm:flex-1">
                    <Link
                      href={`/admin/brands/${brand.id}`}
                      className="block truncate text-base font-semibold after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-3 focus-visible:after:ring-ring/50 focus-visible:after:ring-inset"
                    >
                      {brand.name_ar}
                    </Link>
                    {englishMissing(brand) ? (
                      <span className={cn(chip, "mt-0.5 h-5 bg-warning-soft px-1.5 text-warning")}>{t("englishMissing")}</span>
                    ) : (
                      <span className="block truncate text-[0.8125rem] text-soft-foreground">
                        <bdi dir="ltr">{brand.name_en}</bdi>
                      </span>
                    )}
                  </span>

                  <span className="flex flex-wrap items-center gap-2">
                    {brand.logo ? null : <span className={cn(chip, "bg-muted text-soft-foreground")}>{t("noLogo")}</span>}
                    {brand.is_visible === false ? (
                      <span className={cn(chip, "bg-muted text-soft-foreground")}>
                        <EyeOff className="size-3.5" aria-hidden />
                        {t("hidden")}
                      </span>
                    ) : null}
                    {count > 0 ? (
                      <Link
                        href={brandProductsHref(brand.id)}
                        className="relative z-10 text-sm font-medium text-primary tabular-nums hover:underline"
                      >
                        {t("products", { count })}
                      </Link>
                    ) : (
                      <span className="text-sm text-soft-foreground">{t("emptyBrand")}</span>
                    )}
                  </span>
                </div>

                <ChevronLeft className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              </div>
            </>
          );
        }}
      />
    </div>
  );
}
