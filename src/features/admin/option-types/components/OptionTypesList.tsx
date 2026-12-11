"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ChevronLeft, EyeOff } from "lucide-react";
import { SortableList } from "@/components/admin/SortableList";
import { ApiError } from "@/lib/api/errors";
import { useSortOptionTypes } from "../hooks";
import type { AdminOptionType } from "../schemas";
import { Swatch } from "./Swatch";

/**
 * The option types with their values (SRS §6.6), sorted by dragging the handle. Each card opens the
 * type's page, where its values are edited. The new order shows at once and is saved; if saving
 * fails, the old order comes back.
 */
export function OptionTypesList({ types }: { types: AdminOptionType[] }) {
  const t = useTranslations("OptionTypes");
  const router = useRouter();
  const sort = useSortOptionTypes();
  const [error, setError] = useState<string | undefined>();

  // A local copy, so a drop shows at once; it follows the server's list again after a refresh.
  const [items, setItems] = useState(types);
  const [source, setSource] = useState(types);
  if (source !== types) {
    setSource(types);
    setItems(types);
  }

  function reorder(ids: number[]) {
    const before = items;
    setItems(ids.map((id) => items.find((type) => type.id === id)).filter((type) => type !== undefined));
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
        className="space-y-3"
        itemClassName="flex items-stretch overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10"
        renderItem={(type, handle) => (
          <>
            {handle}
            <Link
              href={`/admin/option-types/${type.id}`}
              className="flex min-w-0 flex-1 items-center gap-3 py-3 pe-3 hover:bg-primary/5 focus-visible:bg-primary/5 focus-visible:outline-none"
            >
              <span className="min-w-0 flex-1 space-y-2">
                <span className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <span className="text-base font-semibold">{type.name_ar}</span>
                  {type.name_en ? (
                    <span className="text-sm text-soft-foreground">
                      <bdi dir="ltr">{type.name_en}</bdi>
                    </span>
                  ) : null}
                  <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-soft-foreground">
                    {t(`display.${type.display ?? "button"}`)}
                  </span>
                </span>
                {type.values.length ? (
                  <span className="flex flex-wrap gap-1.5">
                    {type.values.map((value) => (
                      <span
                        key={value.id}
                        className="inline-flex h-7 items-center gap-1.5 rounded-full bg-muted/70 px-2.5 text-sm"
                      >
                        <Swatch color={value.color_hex} className="size-3.5" />
                        {value.name_ar}
                        {value.is_hidden ? <EyeOff className="size-3.5 text-soft-foreground" aria-label={t("hidden")} /> : null}
                      </span>
                    ))}
                  </span>
                ) : (
                  <span className="block text-sm text-soft-foreground">{t("noValues")}</span>
                )}
              </span>
              <ChevronLeft className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            </Link>
          </>
        )}
      />
    </div>
  );
}
