"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ChevronLeft } from "lucide-react";
import { SortableList } from "@/components/admin/SortableList";
import { StateSwitch } from "@/components/admin/StateSwitch";
import { ApiError } from "@/lib/api/errors";
import { useGovernorateDelivery, useSortGovernorates } from "../hooks";
import type { AdminGovernorate } from "../schemas";

function DeliverySwitch({ governorate }: { governorate: AdminGovernorate }) {
  const t = useTranslations("Locations.governorates");
  const mutation = useGovernorateDelivery(governorate.id);
  return (
    <StateSwitch
      checked={governorate.delivery_enabled}
      label={t("deliveryLabel", { name: governorate.name_ar })}
      onText={t("on")}
      offText={t("off")}
      errorText={t("deliveryError")}
      mutation={mutation}
    />
  );
}

/**
 * The governorates (SRS §6.10): the "delivery enabled" switch for each one, and their order by
 * dragging (shown at once, restored on error). A tap opens the governorate's districts.
 */
export function GovernoratesList({ governorates }: { governorates: AdminGovernorate[] }) {
  const t = useTranslations("Locations");
  const router = useRouter();
  const sort = useSortGovernorates();
  const [error, setError] = useState<string | undefined>();
  const [, startRefresh] = useTransition();

  // A local copy, so a drop shows at once; it follows the server's list again after a refresh.
  const [items, setItems] = useState(governorates);
  const [source, setSource] = useState(governorates);
  if (source !== governorates) {
    setSource(governorates);
    setItems(governorates);
  }

  function reorder(ids: number[]) {
    const next = ids.map((id) => items.find((item) => item.id === id)).filter((item) => item !== undefined);
    const changes = next.flatMap((item, index) => (item.sort === index + 1 ? [] : [{ id: item.id, sort: index + 1 }]));
    setItems(next);
    setError(undefined);
    sort.mutate(changes, {
      onSuccess: () => startRefresh(() => router.refresh()),
      onError: (failure) => {
        const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
        setError(apiError.message || t("sortError"));
        // Some positions may be saved already: the server's order is the truth.
        setItems(governorates);
        startRefresh(() => router.refresh());
      },
    });
  }

  return (
    <section className="grid gap-4 rounded-xl p-4 ring-1 ring-foreground/10 sm:p-5" aria-labelledby="governorates-title">
      <div>
        <h2 id="governorates-title" className="text-base font-semibold">
          {t("governorates.title")} <span className="text-sm font-normal text-soft-foreground">({items.length})</span>
        </h2>
        <p className="mt-0.5 text-sm text-soft-foreground">{t("governorates.hint")}</p>
      </div>

      {error ? (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm/6 text-destructive">
          {error}
        </p>
      ) : null}

      <SortableList
        items={items}
        onReorder={reorder}
        className="divide-y overflow-hidden rounded-lg ring-1 ring-foreground/10"
        itemClassName="flex items-stretch bg-card"
        renderItem={(governorate, handle) => (
          <>
            {handle}
            <div className="flex min-h-14 min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1 py-2 pe-3">
              <Link
                href={`/admin/locations/${governorate.id}`}
                aria-label={t("governorates.open", { name: governorate.name_ar })}
                className="flex min-w-0 flex-1 items-center gap-2 rounded-md hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.9375rem] font-medium">{governorate.name_ar}</span>
                  <span className="block text-sm text-soft-foreground">{t("governorates.districts", { count: governorate.districts_count })}</span>
                </span>
                <ChevronLeft className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              </Link>
              <DeliverySwitch governorate={governorate} />
            </div>
          </>
        )}
      />
    </section>
  );
}
