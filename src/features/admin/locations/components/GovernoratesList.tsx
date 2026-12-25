"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ChevronDown, ChevronLeft, MapPinned, TriangleAlert } from "lucide-react";
import { ActionDialog } from "@/components/admin/ActionDialog";
import { GroupHead, foldSummaryClass } from "@/components/admin/GroupHead";
import { SortableList } from "@/components/admin/SortableList";
import { StateSwitch } from "@/components/admin/StateSwitch";
import { Dialog } from "@/components/admin/ui/dialog";
import { ApiError } from "@/lib/api/errors";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useEnableAllGovernorates, useGovernorateDelivery, useSortGovernorates } from "../hooks";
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
      hideText
    />
  );
}

/** "$3 · 1-2 يوم" or "مجاني" (REQ13 16): the fee as saved, nothing computed. */
function useFeeText() {
  const t = useTranslations("Locations.governorates");
  return (governorate: AdminGovernorate) => {
    const fee = Number(governorate.delivery_fee) === 0 ? t("free") : formatPrice(governorate.delivery_fee ?? "0");
    const { delivery_days_min: min, delivery_days_max: max } = governorate;
    if (min == null && max == null) return fee;
    return `${fee} · ${min != null && max != null && min !== max ? t("daysRange", { min, max }) : t("days", { count: max ?? min ?? 0 })}`;
  };
}

/** A governorate's row: its name (opens its districts), how many districts, the switch. */
function Row({ governorate, muted = false }: { governorate: AdminGovernorate; muted?: boolean }) {
  const t = useTranslations("Locations.governorates");
  const noDistricts = governorate.delivery_enabled && governorate.districts_count === 0;
  const feeText = useFeeText();
  return (
    <div className="flex min-h-14 min-w-0 flex-1 items-center gap-3 py-2 pe-3 ps-1">
      <Link
        href={`/admin/locations/${governorate.id}`}
        aria-label={t("open", { name: governorate.name_ar })}
        className="flex min-w-0 flex-1 items-center gap-2 rounded-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[0.9375rem] font-bold">{governorate.name_ar}</span>
          {noDistricts ? (
            <span className="flex items-center gap-1 text-[0.6875rem] font-medium text-warning">
              <TriangleAlert className="size-3 shrink-0" aria-hidden />
              {t("noDistricts")}
            </span>
          ) : (
            <span className={cn("block text-xs text-soft-foreground", muted && "opacity-70")}>
              {t("districts", { count: governorate.districts_count })}
              {governorate.delivery_enabled ? (
                governorate.delivery_fee == null ? (
                  <span className="font-medium text-warning"> · {t("setFee")}</span>
                ) : (
                  <> · {feeText(governorate)}</>
                )
              ) : null}
            </span>
          )}
        </span>
      </Link>
      <DeliverySwitch governorate={governorate} />
      <ChevronLeft className="size-4 shrink-0 text-muted-foreground" aria-hidden />
    </div>
  );
}

/**
 * The governorates (SRS §6.10), owner's design: the enabled ones first, in their order by dragging
 * (shown at once, restored on error), each with its switch; the disabled ones folded below ("معطّلة
 * (n)"), not sortable, and the switch brings one back up. "Enable all" asks first. A tap on a name
 * opens the governorate's districts.
 */
export function GovernoratesList({ governorates }: { governorates: AdminGovernorate[] }) {
  const t = useTranslations("Locations");
  const router = useRouter();
  const sort = useSortGovernorates();
  const enableAll = useEnableAllGovernorates();
  const [error, setError] = useState<string | undefined>();
  const [confirming, setConfirming] = useState(false);
  const [confirmError, setConfirmError] = useState<string | undefined>();
  const [refreshing, startRefresh] = useTransition();

  const enabled = governorates.filter((item) => item.delivery_enabled);
  const disabled = governorates.filter((item) => !item.delivery_enabled);

  // A local copy, so a drop shows at once; it follows the server's list again after a refresh.
  const [items, setItems] = useState(enabled);
  const [source, setSource] = useState(governorates);
  if (source !== governorates) {
    setSource(governorates);
    setItems(enabled);
  }

  function reorder(ids: number[]) {
    const next = ids.map((id) => items.find((item) => item.id === id)).filter((item) => item !== undefined);
    const changes = next.flatMap((item, index) => (item.sort === index + 1 ? [] : [{ id: item.id, sort: index + 1 }]));
    // With their new places, so another drag before the refresh counts from here.
    setItems(next.map((item, index) => ({ ...item, sort: index + 1 })));
    setError(undefined);
    sort.mutate(changes, {
      onSuccess: () => startRefresh(() => router.refresh()),
      onError: (failure) => {
        const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
        setError(apiError.message || t("sortError"));
        // Some positions may be saved already: the server's order is the truth.
        setItems(enabled);
        startRefresh(() => router.refresh());
      },
    });
  }

  function confirmEnableAll() {
    setConfirmError(undefined);
    enableAll.mutate(
      disabled.map((item) => item.id),
      {
        onSuccess: () =>
          startRefresh(() => {
            setConfirming(false);
            router.refresh();
          }),
        onError: (failure) => {
          const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
          setConfirmError(apiError.message || t("governorates.enableAllError"));
          startRefresh(() => router.refresh());
        },
      },
    );
  }

  const preview = disabled.slice(0, 3).map((item) => item.name_ar).join("، ") + (disabled.length > 3 ? "…" : "");

  return (
    <section className="grid gap-4 rounded-xl border border-line bg-card p-4 sm:p-5" aria-labelledby="governorates-title">
      <GroupHead
        icon={MapPinned}
        id="governorates-title"
        title={`${t("governorates.title")} (${enabled.length})`}
        hint={t("governorates.hint")}
        side={
          disabled.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                setConfirmError(undefined);
                setConfirming(true);
              }}
              className="text-sm font-semibold text-sec-btn underline-offset-2 hover:underline focus-visible:underline focus-visible:outline-none"
            >
              {t("governorates.enableAll")}
            </button>
          ) : null
        }
      />

      {error ? (
        <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2.5 text-sm/6 text-destructive">
          {error}
        </p>
      ) : null}

      {items.length === 0 ? (
        <p className="rounded-lg bg-warning-soft px-3 py-3 text-sm/6 font-medium text-warning">{t("governorates.noneEnabled")}</p>
      ) : (
        <SortableList
          items={items}
          onReorder={reorder}
          className="divide-y divide-line overflow-hidden rounded-lg border border-line"
          itemClassName="flex items-stretch bg-card hover:bg-row-hover"
          renderItem={(governorate, handle) => (
            <>
              {handle}
              <Row governorate={governorate} />
            </>
          )}
        />
      )}

      {disabled.length > 0 ? (
        <details className="group overflow-hidden rounded-lg border border-line">
          <summary className={cn(foldSummaryClass, "min-h-12 bg-muted/60 text-chip-ink hover:bg-muted")}>
            <span className="min-w-0 flex-1">
              <span className="block">{t("governorates.disabled", { count: disabled.length })}</span>
              <span className="block truncate text-xs font-normal text-soft-foreground group-open:hidden">{preview}</span>
            </span>
            <ChevronDown className="size-4.5 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180" aria-hidden />
          </summary>
          <ul className="divide-y divide-line">
            {disabled.map((governorate) => (
              <li key={governorate.id} className="flex bg-card ps-3 hover:bg-row-hover">
                <Row governorate={governorate} muted />
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      <Dialog
        open={confirming}
        onOpenChange={(next) => {
          if (!enableAll.isPending && !refreshing) setConfirming(next);
        }}
      >
        <ActionDialog
          title={t("governorates.enableAllTitle")}
          description={t("governorates.enableAllText", { count: disabled.length })}
          submitLabel={t("governorates.enableAllConfirm")}
          busy={enableAll.isPending || refreshing}
          error={confirmError}
          onSubmit={confirmEnableAll}
        />
      </Dialog>
    </section>
  );
}
