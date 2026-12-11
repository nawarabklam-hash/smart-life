"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { EyeOff, Pencil, Plus } from "lucide-react";
import { SortableList } from "@/components/admin/SortableList";
import { Button } from "@/components/admin/ui/button";
import { ApiError } from "@/lib/api/errors";
import { useSortOptionValues } from "../hooks";
import type { AdminOptionType, AdminOptionValue } from "../schemas";
import { Swatch } from "./Swatch";
import { ValueDialog } from "./ValueDialog";

/**
 * A type's values (SRS §6.6): colour (for a colour type), names, hidden badge and the number of
 * products using each one. Dragging the handle reorders them (saved at once, restored on error);
 * a tap opens the value in a dialog, and "add a value" opens an empty one.
 */
export function ValuesManager({ type, canDelete }: { type: AdminOptionType; canDelete: boolean }) {
  const t = useTranslations("OptionTypes");
  const router = useRouter();
  const sort = useSortOptionValues(type.id);
  const [error, setError] = useState<string | undefined>();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AdminOptionValue | undefined>();

  // A local copy, so a drop shows at once; it follows the server's values again after a refresh.
  const [items, setItems] = useState(type.values);
  const [source, setSource] = useState(type.values);
  if (source !== type.values) {
    setSource(type.values);
    setItems(type.values);
  }

  function reorder(ids: number[]) {
    const before = items;
    setItems(ids.map((id) => items.find((value) => value.id === id)).filter((value) => value !== undefined));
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

  function openValue(value: AdminOptionValue | undefined) {
    setEditing(value);
    setOpen(true);
  }

  return (
    <section className="grid gap-4 rounded-xl p-4 ring-1 ring-foreground/10 sm:p-5" aria-labelledby={`values-${type.id}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id={`values-${type.id}`} className="text-base font-semibold">
            {t("valueList.title")} <span className="text-sm font-normal text-soft-foreground">({t("values", { count: items.length })})</span>
          </h2>
          {items.length ? <p className="mt-0.5 text-sm text-soft-foreground">{t("valueList.hint")}</p> : null}
        </div>
        <Button type="button" variant="outline" className="h-10 gap-1.5 rounded-lg px-3" onClick={() => openValue(undefined)}>
          <Plus className="size-4" aria-hidden />
          {t("valueList.add")}
        </Button>
      </div>

      {error ? (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm/6 text-destructive">
          {error}
        </p>
      ) : null}

      {items.length === 0 ? (
        <p className="rounded-lg bg-muted/60 px-3 py-6 text-center text-soft-foreground">{t("noValues")}</p>
      ) : (
        <SortableList
          items={items}
          onReorder={reorder}
          className="divide-y overflow-hidden rounded-lg ring-1 ring-foreground/10"
          itemClassName="flex items-stretch bg-card"
          renderItem={(value, handle) => (
            <>
              {handle}
              <button
                type="button"
                onClick={() => openValue(value)}
                aria-label={`${t("valueList.edit")}: ${value.name_ar}`}
                className="flex min-h-12 min-w-0 flex-1 items-center gap-3 py-2 pe-3 text-start hover:bg-primary/5 focus-visible:bg-primary/5 focus-visible:outline-none"
              >
                <Swatch color={value.color_hex} className="size-6" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.9375rem] font-medium">{value.name_ar}</span>
                  {value.name_en && value.name_en !== value.name_ar ? (
                    <span className="block truncate text-sm text-soft-foreground">
                      <bdi dir="ltr">{value.name_en}</bdi>
                    </span>
                  ) : null}
                </span>
                {value.is_hidden ? (
                  <span className="inline-flex h-6 shrink-0 items-center gap-1 rounded-full bg-muted px-2 text-xs font-semibold text-soft-foreground">
                    <EyeOff className="size-3.5" aria-hidden />
                    {t("hidden")}
                  </span>
                ) : null}
                <span className="shrink-0 text-sm text-soft-foreground">{t("products", { count: value.products_count ?? 0 })}</span>
                <Pencil className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              </button>
            </>
          )}
        />
      )}

      <ValueDialog type={type} value={editing} open={open} onOpenChange={setOpen} canDelete={canDelete} />
    </section>
  );
}
