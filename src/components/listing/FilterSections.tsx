"use client";

import { Check, Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Checkbox } from "@/components/ui/Checkbox";
import { Switch } from "@/components/ui/Switch";
import type { Facets } from "@/lib/api/types";
import { formatCount } from "@/lib/format";
import type { Filters } from "@/lib/listing";
import { cn } from "@/lib/utils";

/** Brands shown in the phone panel before "Show all (X)" (owner's spec). */
const BRANDS_FIRST = 5;
/** Past this many brands, the desktop brand list gets a small search box (owner's spec). */
const BRANDS_SEARCH_FROM = 9;

export type OptionFacet = Facets["options"][number];

/** One option type's chosen values replaced, the type dropped when none is left. */
export function withOption(filters: Filters, typeId: number, ids: number[]): Filters {
  const options = { ...filters.options };
  if (ids.length > 0) options[typeId] = ids;
  else delete options[typeId];
  return { ...filters, options };
}

/**
 * Option types in the filters' order (owner's spec): colours first, then the rest (storage...) in
 * the server's order.
 */
export function orderedOptions(options: Facets["options"]): Facets["options"] {
  return [...options.filter((type) => type.display === "swatch"), ...options.filter((type) => type.display !== "swatch")];
}

/** A dark colour gets a white check mark, a light one a black mark (from the API's hex). */
function isDark(hex: string | null | undefined): boolean {
  if (!hex || !/^#[0-9a-f]{6}$/i.test(hex)) return false;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b < 150;
}

export function toggled(ids: number[], id: number): number[] {
  return ids.includes(id) ? ids.filter((each) => each !== id) : [...ids, id];
}

/**
 * The phone filter panel's content (owner's category spec): in stock only, brands with their
 * counts, then each option type from the facets (colours as circles, the rest as pills, like the
 * product page). Every change goes to `onChange` with the whole new set, kept as a draft until
 * "Show X products". No price filter (owner's decision).
 */
export function FilterSections({ facets, value, onChange }: { facets: Facets; value: Filters; onChange: (next: Filters) => void }) {
  const t = useTranslations("Listing");
  return (
    <div className="divide-y divide-border">
      <Section>
        <Switch label={t("availableOnly")} checked={value.available} onChange={(available) => onChange({ ...value, available })} />
      </Section>
      {facets.brands.length > 0 ? (
        <Section title={t("brand")}>
          <BrandChecklist brands={facets.brands} selected={value.brands} onChange={(brands) => onChange({ ...value, brands })} collapse />
        </Section>
      ) : null}
      {orderedOptions(facets.options).map((type) => {
        const selected = value.options[type.type_id] ?? [];
        return (
          <Section key={type.type_id} title={type.name}>
            <OptionValues type={type} selected={selected} onToggle={(id) => onChange(withOption(value, type.type_id, toggled(selected, id)))} />
          </Section>
        );
      })}
    </div>
  );
}

function Section({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <section className="py-4 first:pt-0">
      {title ? <h3 className="mb-3 text-sm font-bold">{title}</h3> : null}
      {children}
    </section>
  );
}

/**
 * Brand checkboxes with their counts. `collapse` (phones): the first five, then "Show all (X)".
 * Otherwise (desktop): all of them, with a search box once there are more than eight.
 */
export function BrandChecklist({
  brands,
  selected,
  onChange,
  collapse = false,
}: {
  brands: Facets["brands"];
  selected: number[];
  onChange: (brands: number[]) => void;
  collapse?: boolean;
}) {
  const t = useTranslations("Listing");
  // Open from the start when a chosen brand sits past the first five, so it is never hidden.
  const [all, setAll] = useState(() => brands.slice(BRANDS_FIRST).some((brand) => selected.includes(brand.id)));
  const [find, setFind] = useState("");
  const searchable = !collapse && brands.length >= BRANDS_SEARCH_FROM;
  const needle = find.trim().toLocaleLowerCase();

  let shown = brands;
  if (collapse && !all) shown = brands.slice(0, BRANDS_FIRST);
  if (searchable && needle) shown = brands.filter((brand) => brand.name.toLocaleLowerCase().includes(needle));

  return (
    <>
      {searchable ? (
        <div className="relative mb-2">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-fg-muted" aria-hidden />
          <input
            type="search"
            value={find}
            onChange={(event) => setFind(event.target.value)}
            aria-label={t("findBrand")}
            placeholder={t("findBrand")}
            className="h-10 w-full rounded-full border border-control-border bg-surface ps-9 pe-3 text-sm placeholder:text-fg-muted focus:border-primary focus:outline-2 focus:outline-primary/30 [&::-webkit-search-cancel-button]:hidden"
          />
        </div>
      ) : null}
      <ul className="space-y-0.5">
        {shown.map((brand) => (
          <li key={brand.id}>
            <Checkbox
              checked={selected.includes(brand.id)}
              onChange={() => onChange(toggled(selected, brand.id))}
              end={
                brand.count !== undefined ? (
                  <span className="text-xs text-fg-muted" dir="ltr">
                    ({formatCount(brand.count)})
                  </span>
                ) : null
              }
            >
              {brand.name}
            </Checkbox>
          </li>
        ))}
        {shown.length === 0 ? <li className="py-2 text-sm text-fg-muted">{t("noBrandMatch")}</li> : null}
      </ul>
      {collapse && brands.length > BRANDS_FIRST ? (
        <button
          type="button"
          onClick={() => setAll(!all)}
          aria-expanded={all}
          className="mt-1 min-h-10 text-sm font-semibold text-primary hover:text-primary-hover focus-visible:outline-2 focus-visible:outline-primary"
        >
          {all ? t("showLess") : t("showAll", { count: brands.length })}
        </button>
      ) : null}
    </>
  );
}

/**
 * An option type's values: colour circles (`swatch`) or text pills, as the server says. Each circle
 * has its colour's name under it (11px, bold when chosen) and as its accessible name (owner's spec).
 * `large` (desktop panel): 28px circles; the phone panel's are 26px.
 */
export function OptionValues({
  type,
  selected,
  onToggle,
  large = false,
}: {
  type: OptionFacet;
  selected: number[];
  onToggle: (id: number) => void;
  large?: boolean;
}) {
  return (
    <div role="group" aria-label={type.name} className={cn("flex flex-wrap", type.display === "swatch" ? "gap-x-1 gap-y-2" : "gap-2.5")}>
      {type.values.map((option) => {
        const on = selected.includes(option.id);
        if (type.display !== "swatch") {
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={on}
              onClick={() => onToggle(option.id)}
              className={cn(
                "min-h-10 rounded-full border px-4 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                on ? "border-primary bg-brand-soft font-bold text-primary-on-soft" : "border-control-border hover:border-primary",
              )}
            >
              {option.name}
            </button>
          );
        }
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={on}
            aria-label={option.name}
            onClick={() => onToggle(option.id)}
            className="group flex w-15 flex-col items-center gap-1.5 rounded-lg py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span
              className={cn(
                "grid place-items-center rounded-full ring-offset-2 ring-offset-surface",
                large ? "size-9" : "size-8.5",
                on ? "ring-2 ring-primary" : "group-hover:ring-1 group-hover:ring-control-border",
              )}
            >
              <span
                className={cn(
                  "grid place-items-center rounded-full border border-swatch-border dark:border-0 dark:ring-[1.5px] dark:ring-swatch-border",
                  large ? "size-7" : "size-6.5",
                )}
                // The one allowed inline colour: it comes from the API (CLAUDE.md, Design).
                style={{ backgroundColor: option.color_hex ?? undefined }}
              >
                {on ? <Check className={cn("size-4", isDark(option.color_hex) ? "text-white" : "text-black")} strokeWidth={3} aria-hidden /> : null}
              </span>
            </span>
            <span aria-hidden className={cn("line-clamp-2 text-center text-[11px] leading-tight", on ? "font-bold text-fg" : "text-fg-muted")}>
              {option.name}
            </span>
          </button>
        );
      })}
    </div>
  );
}
