"use client";

import { useTranslations } from "next-intl";
import type { OptionTypeView, VariantView } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { valueIn, valueState, type ViewProduct } from "../variants";

/**
 * The option types of a product, up to two (SRS §2.4, §2.5): "Colour: Black" above each, then
 * colour circles (`swatch`) or text pills (`button`), as the server says. A combination that is
 * missing or out of stock is crossed out; a value no available variant has cannot be chosen.
 */
export function OptionPicker({
  product,
  current,
  onPick,
}: {
  product: ViewProduct;
  current: VariantView;
  onPick: (type: OptionTypeView, valueId: number) => void;
}) {
  const t = useTranslations("Product");
  if (product.option_types.length === 0) return null;

  return (
    <div className="space-y-5" aria-label={t("options")} role="group">
      {product.option_types.map((type) => {
        const selectedId = valueIn(current, type);
        const selected = type.values.find((value) => value.id === selectedId);
        const labelId = `option-${type.id}`;
        return (
          <div key={type.id}>
            <p id={labelId} className="mb-2.5 text-sm">
              {type.name}: <span className="font-bold">{selected?.name}</span>
            </p>
            <div role="radiogroup" aria-labelledby={labelId} className="flex flex-wrap gap-2.5">
              {type.values.map((value) => {
                const state = valueState(product, current, type, value.id);
                const checked = value.id === selectedId;
                const name = state.crossed ? t("valueUnavailable", { name: value.name }) : value.name;
                const common = {
                  type: "button" as const,
                  role: "radio",
                  "aria-checked": checked,
                  disabled: state.disabled && !checked,
                  onClick: () => !checked && onPick(type, value.id),
                };

                if (type.display === "swatch") {
                  return (
                    <button
                      key={value.id}
                      {...common}
                      aria-label={name}
                      title={value.name}
                      className={cn(
                        "relative grid size-10 place-items-center rounded-full ring-offset-2 ring-offset-surface focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary disabled:opacity-40",
                        checked ? "ring-2 ring-primary" : "hover:ring-1 hover:ring-control-border",
                      )}
                    >
                      <span
                        className="size-full overflow-hidden rounded-full border border-swatch-border dark:border-0 dark:ring-[1.5px] dark:ring-swatch-border"
                        // The one allowed inline colour: it comes from the API (CLAUDE.md, Design).
                        style={{ backgroundColor: value.color_hex ?? undefined }}
                      />
                      {state.crossed ? (
                        <span
                          className="pointer-events-none absolute h-0.5 w-11 -rotate-45 rounded-full bg-fg-muted ring-1 ring-surface"
                          aria-hidden
                        />
                      ) : null}
                    </button>
                  );
                }

                return (
                  <button
                    key={value.id}
                    {...common}
                    aria-label={state.crossed ? name : undefined}
                    className={cn(
                      "min-h-10 rounded-full border px-4 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-40",
                      checked ? "border-primary bg-brand-soft font-bold text-primary-on-soft" : "border-control-border hover:border-primary",
                      state.crossed && !checked && "text-fg-muted line-through",
                      state.crossed && checked && "line-through",
                    )}
                  >
                    {value.name}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
