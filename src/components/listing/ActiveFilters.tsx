import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { Facets } from "@/lib/api/types";
import { filtersOf, listingHref, NO_FILTERS, withFilters, type Filters, type ListingState } from "@/lib/listing";

type Chip = { key: string; label: string; without: Filters };

/**
 * The filters that are on, as small pills with × (owner's category spec), then "Clear all". Each
 * is a link to the same list without it. Names come from the facets; a choice the facets no longer
 * list (it matches nothing now) still shows, by its kind, so it can be removed. Nothing when no
 * filter is on.
 */
export function ActiveFilters({ basePath, q, state, facets }: { basePath: string; q?: string; state: ListingState; facets: Facets }) {
  const t = useTranslations("Listing");
  const filters = filtersOf(state);
  const chips: Chip[] = [];

  if (filters.available) chips.push({ key: "available", label: t("availableOnly"), without: { ...filters, available: false } });
  for (const id of filters.brands) {
    const name = facets.brands.find((brand) => brand.id === id)?.name ?? t("brand");
    chips.push({ key: `brand-${id}`, label: name, without: { ...filters, brands: filters.brands.filter((each) => each !== id) } });
  }
  for (const [typeId, ids] of Object.entries(filters.options)) {
    const type = facets.options.find((each) => String(each.type_id) === typeId);
    for (const id of ids) {
      const rest = ids.filter((each) => each !== id);
      const options = { ...filters.options };
      if (rest.length > 0) options[typeId] = rest;
      else delete options[typeId];
      const name = type?.values.find((value) => value.id === id)?.name ?? type?.name ?? t("option");
      chips.push({ key: `opt-${typeId}-${id}`, label: name, without: { ...filters, options } });
    }
  }

  if (chips.length === 0) return null;

  return (
    <ul aria-label={t("activeFilters")} className="flex flex-wrap items-center gap-2">
      {chips.map((chip) => (
        <li key={chip.key}>
          <Link
            href={listingHref(basePath, withFilters(state, chip.without), q)}
            scroll={false}
            aria-label={t("removeFilter", { name: chip.label })}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-field-border bg-surface ps-3 pe-2 text-xs font-semibold text-primary-on-soft hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span>{chip.label}</span>
            <X className="size-3.5" aria-hidden />
          </Link>
        </li>
      ))}
      <li>
        <Link
          href={listingHref(basePath, withFilters(state, NO_FILTERS), q)}
          scroll={false}
          className="inline-flex min-h-8 items-center px-2 text-xs font-semibold text-primary-on-soft hover:underline"
        >
          {t("clearAll")}
        </Link>
      </li>
    </ul>
  );
}
