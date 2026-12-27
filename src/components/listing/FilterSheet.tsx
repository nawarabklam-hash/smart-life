"use client";

import { SlidersHorizontal } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { buttonStyles } from "@/components/ui/button-styles";
import { useRouter } from "@/i18n/navigation";
import type { Facets } from "@/lib/api/types";
import { formatCount } from "@/lib/format";
import {
  activeFilterCount,
  filtersOf,
  listingHref,
  listingSearch,
  NO_FILTERS,
  withFilters,
  type Filters,
  type ListingState,
} from "@/lib/listing";
import { FilterSections } from "./FilterSections";
import { useFilterPreview, type ListingSource } from "./hooks";
import { toolbarButton } from "./toolbar-styles";

/**
 * Phones (owner's category spec): the "Filter" button with the number of filters on, opening a
 * panel from the bottom. Choices stay a draft, with the live number of products they would give,
 * until "Show X products" applies them (a new address, back on the first page).
 */
export function FilterSheet({
  source,
  basePath,
  state,
  facets,
  total,
}: {
  source: ListingSource;
  basePath: string;
  state: ListingState;
  facets: Facets;
  total: number;
}) {
  const t = useTranslations("Listing");
  const router = useRouter();
  const applied = filtersOf(state);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Filters>(applied);

  const changed = listingSearch(withFilters(state, draft)) !== listingSearch(withFilters(state, applied));
  const preview = useFilterPreview({ source, filters: draft, category: state.category, enabled: open && changed });
  const shownFacets = changed && preview.data ? preview.data.facets : facets;
  const count = changed ? preview.data?.total : total;
  const waiting = changed && (preview.isFetching || preview.isPlaceholderData || preview.data === undefined);
  const activeCount = activeFilterCount(applied);

  const onOpenChange = (next: boolean) => {
    // Each opening starts from what is applied now.
    if (next) setDraft(applied);
    setOpen(next);
  };

  const apply = () => {
    setOpen(false);
    if (changed) router.push(listingHref(basePath, withFilters(state, draft), source.q));
  };

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      tall
      triggerClassName={toolbarButton}
      trigger={
        <>
          <SlidersHorizontal className="size-4.5" aria-hidden />
          {t("filter")}
          {activeCount > 0 ? (
            <span className="grid min-w-5 place-items-center rounded-full bg-primary px-1 text-[11px] font-bold text-on-primary" dir="ltr">
              <span className="sr-only">{t("activeCount", { count: activeCount })}</span>
              <span aria-hidden>{activeCount}</span>
            </span>
          ) : null}
        </>
      }
      title={t("filter")}
      closeLabel={t("close")}
      footer={
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => setDraft(NO_FILTERS)} className={buttonStyles({ variant: "ghost", className: "shrink-0" })}>
            {t("clearAll")}
          </button>
          <button type="button" onClick={apply} aria-busy={waiting} className={buttonStyles({ className: "flex-1" })}>
            {count === undefined ? t("showResults") : t("showCount", { count, formatted: formatCount(count) })}
          </button>
        </div>
      }
    >
      <FilterSections facets={shownFacets} value={draft} onChange={setDraft} />
    </BottomSheet>
  );
}
