"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { EyeOff, Pencil, Plus } from "lucide-react";
import { SortableList } from "@/components/admin/SortableList";
import { Button } from "@/components/admin/ui/button";
import { ApiError } from "@/lib/api/errors";
import { useSortDistricts } from "../hooks";
import type { AdminDistrict, AdminGovernorate } from "../schemas";
import { DistrictDialog } from "./DistrictDialog";

/**
 * One governorate's districts (SRS §6.10): add, edit, hide and order. Dragging the handle saves the
 * new order at once (restored on error); a tap opens the district, "add a district" an empty dialog.
 */
export function DistrictsManager({ governorate, districts }: { governorate: AdminGovernorate; districts: AdminDistrict[] }) {
  const t = useTranslations("Locations");
  const router = useRouter();
  const sort = useSortDistricts();
  const [error, setError] = useState<string | undefined>();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AdminDistrict | undefined>();

  // A local copy, so a drop shows at once; it follows the server's list again after a refresh.
  const [items, setItems] = useState(districts);
  const [source, setSource] = useState(districts);
  if (source !== districts) {
    setSource(districts);
    setItems(districts);
  }

  function reorder(ids: number[]) {
    const before = items;
    setItems(ids.map((id) => items.find((item) => item.id === id)).filter((item) => item !== undefined));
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

  function openDistrict(district: AdminDistrict | undefined) {
    setEditing(district);
    setOpen(true);
  }

  return (
    <section className="grid gap-4 rounded-xl p-4 ring-1 ring-foreground/10 sm:p-5" aria-labelledby="districts-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="districts-title" className="text-base font-semibold">
            {t("districts.title")} <span className="text-sm font-normal text-soft-foreground">({items.length})</span>
          </h2>
          {items.length ? <p className="mt-0.5 text-sm text-soft-foreground">{t("districts.hint")}</p> : null}
        </div>
        <Button type="button" variant="outline" className="h-10 gap-1.5 rounded-lg px-3" onClick={() => openDistrict(undefined)}>
          <Plus className="size-4" aria-hidden />
          {t("districts.add")}
        </Button>
      </div>

      {error ? (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm/6 text-destructive">
          {error}
        </p>
      ) : null}

      {items.length === 0 ? (
        <p className="rounded-lg bg-muted/60 px-3 py-6 text-center text-soft-foreground">{t("districts.empty")}</p>
      ) : (
        <SortableList
          items={items}
          onReorder={reorder}
          className="divide-y overflow-hidden rounded-lg ring-1 ring-foreground/10"
          itemClassName="flex items-stretch bg-card"
          renderItem={(district, handle) => (
            <>
              {handle}
              <button
                type="button"
                onClick={() => openDistrict(district)}
                aria-label={`${t("districts.edit")}: ${district.name_ar}`}
                className="flex min-h-12 min-w-0 flex-1 items-center gap-3 py-2 pe-3 text-start hover:bg-primary/5 focus-visible:bg-primary/5 focus-visible:outline-none"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.9375rem] font-medium">{district.name_ar}</span>
                  {district.name_en ? (
                    <span className="block truncate text-sm text-soft-foreground">
                      <bdi dir="ltr">{district.name_en}</bdi>
                    </span>
                  ) : null}
                </span>
                {district.is_visible ? null : (
                  <span className="inline-flex h-6 shrink-0 items-center gap-1 rounded-full bg-muted px-2 text-xs font-semibold text-soft-foreground">
                    <EyeOff className="size-3.5" aria-hidden />
                    {t("districts.hidden")}
                  </span>
                )}
                <Pencil className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              </button>
            </>
          )}
        />
      )}

      <DistrictDialog governorate={governorate} district={editing} open={open} onOpenChange={setOpen} />
    </section>
  );
}
