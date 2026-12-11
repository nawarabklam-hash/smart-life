"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ChevronLeft, EyeOff } from "lucide-react";
import { SortableList } from "@/components/admin/SortableList";
import { ApiError } from "@/lib/api/errors";
import { useSortBrands } from "../hooks";
import type { AdminBrand } from "../schemas";
import { BrandLogo } from "./BrandLogo";

/**
 * The brands with their logos and product counts (SRS §6.6), sorted by dragging the handle.
 * The new order shows at once and is saved; if saving fails, the old order comes back.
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
        className="divide-y overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10"
        itemClassName="flex items-stretch bg-card"
        renderItem={(brand, handle) => (
          <>
            {handle}
            <Link
              href={`/admin/brands/${brand.id}`}
              className="flex min-h-16 min-w-0 flex-1 items-center gap-3 py-2 pe-3 hover:bg-primary/5 focus-visible:bg-primary/5 focus-visible:outline-none"
            >
              <BrandLogo logo={brand.logo} className="h-12 w-20" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-base font-semibold">{brand.name_ar}</span>
                {brand.name_en ? (
                  <span className="block truncate text-sm text-soft-foreground">
                    <bdi dir="ltr">{brand.name_en}</bdi>
                  </span>
                ) : null}
              </span>
              {brand.is_visible === false ? (
                <span className="inline-flex h-6 shrink-0 items-center gap-1 rounded-full bg-muted px-2 text-xs font-semibold text-soft-foreground">
                  <EyeOff className="size-3.5" aria-hidden />
                  {t("hidden")}
                </span>
              ) : null}
              <span className="hidden shrink-0 text-sm text-soft-foreground sm:inline">
                {t("products", { count: brand.products_count ?? 0 })}
              </span>
              <ChevronLeft className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            </Link>
          </>
        )}
      />
    </div>
  );
}
