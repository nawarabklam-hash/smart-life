"use client";

import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { useOptimistic, useState, useTransition, type ReactNode } from "react";
import { Popover } from "@/components/ui/Popover";
import { useRouter } from "@/i18n/navigation";
import type { Facets } from "@/lib/api/types";
import { formatCount } from "@/lib/format";
import { filtersOf, listingHref, withFilters, type Filters, type ListingState } from "@/lib/listing";
import { cn } from "@/lib/utils";
import { BrandChecklist, OptionValues, orderedOptions, toggled, withOption } from "./FilterSections";

const pill =
  "inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
const pillIdle = "border-control-border bg-surface text-fg hover:bg-surface-muted";
const pillOn = "border-control-border bg-brand-soft font-semibold text-primary-on-soft hover:bg-brand-soft-hover";

/**
 * Desktop (owner's category spec): one row of filter pills above the grid. "In stock only" toggles
 * at once; "Brand ▾" and each option type ("Colour ▾", "Storage ▾"...) open a small panel whose
 * choice applies with "Apply" or when the panel closes (Escape, a click outside). A pill with a
 * filter on is light blue with its value or count ("Brand · 2"). Order: in stock, brand, colours,
 * then the other option types. The sort is on the title's line.
 * The choice shows on the pills straight away while the new list loads.
 */
export function FilterBar({
  basePath,
  q,
  state,
  facets,
}: {
  basePath: string;
  q?: string;
  state: ListingState;
  facets: Facets;
}) {
  const t = useTranslations("Listing");
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [filters, setFilters] = useOptimistic(filtersOf(state));

  const apply = (next: Filters) =>
    startTransition(() => {
      setFilters(next);
      router.push(listingHref(basePath, withFilters(state, next), q), { scroll: false });
    });

  // One chosen value by its name, more by their number (owner's spec).
  const summary = (names: string[]) => (names.length === 0 ? null : names.length === 1 ? names[0] : formatCount(names.length));

  return (
    <div aria-busy={pending}>
      <div role="group" aria-label={t("filters")} className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-pressed={filters.available}
          onClick={() => apply({ ...filters, available: !filters.available })}
          className={cn(pill, filters.available ? "border-primary bg-brand-soft font-semibold text-primary-on-soft" : pillIdle)}
        >
          {t("availableOnly")}
        </button>

        {facets.brands.length > 0 ? (
          <FilterPopover
            title={t("brand")}
            summary={summary(facets.brands.filter((brand) => filters.brands.includes(brand.id)).map((brand) => brand.name))}
            applied={filters.brands}
            none={[]}
            onApply={(brands) => apply({ ...filters, brands })}
          >
            {(draft, setDraft) => <BrandChecklist brands={facets.brands} selected={draft} onChange={setDraft} />}
          </FilterPopover>
        ) : null}

        {orderedOptions(facets.options).map((type) => {
          const chosen = filters.options[type.type_id] ?? [];
          return (
            <FilterPopover
              key={type.type_id}
              title={type.name}
              summary={summary(type.values.filter((value) => chosen.includes(value.id)).map((value) => value.name))}
              applied={chosen}
              none={[]}
              onApply={(ids) => apply(withOption(filters, type.type_id, ids))}
            >
              {(draft, setDraft) => <OptionValues type={type} selected={draft} onToggle={(id) => setDraft(toggled(draft, id))} large />}
            </FilterPopover>
          );
        })}
      </div>
    </div>
  );
}

/**
 * One filter pill and its panel. The panel works on a copy of the applied choice: "Clear" empties
 * it, "Apply" or closing the panel applies it when it changed.
 */
function FilterPopover({
  title,
  summary,
  applied,
  none,
  onApply,
  children,
}: {
  title: string;
  summary: string | null;
  applied: number[];
  none: number[];
  onApply: (next: number[]) => void;
  children: (draft: number[], setDraft: (next: number[]) => void) => ReactNode;
}) {
  const t = useTranslations("Listing");
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(applied);

  const same = (a: number[], b: number[]) => a.length === b.length && a.every((id) => b.includes(id));
  const onOpenChange = (next: boolean) => {
    if (next) setDraft(applied);
    else if (!same(draft, applied)) onApply(draft);
    setOpen(next);
  };

  return (
    <Popover
      open={open}
      onOpenChange={onOpenChange}
      label={title}
      closeLabel={t("close")}
      triggerClassName={cn(pill, summary ? pillOn : pillIdle, open && !summary && "bg-surface-muted")}
      trigger={
        <>
          <span>{title}</span>
          {summary ? (
            <span className="max-w-32 truncate" dir="auto">
              · {summary}
            </span>
          ) : null}
          <ChevronDown className={cn("size-4 transition-transform motion-reduce:transition-none", open && "rotate-180")} aria-hidden />
        </>
      }
    >
      <div className="max-h-80 overflow-y-auto overscroll-contain px-4 pt-1 pb-4">{children(draft, setDraft)}</div>
      <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-3">
        <button
          type="button"
          onClick={() => setDraft(none)}
          disabled={draft.length === 0}
          className="min-h-10 px-1 text-sm font-semibold text-primary hover:text-primary-hover disabled:text-fg-subtle focus-visible:outline-2 focus-visible:outline-primary"
        >
          {t("clear")}
        </button>
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          className="inline-flex min-h-10 items-center rounded-full bg-primary px-5 text-sm font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {t("apply")}
        </button>
      </div>
    </Popover>
  );
}
