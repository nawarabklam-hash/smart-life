"use client";

import { Minus, Plus, ShoppingCart } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { cn } from "@/lib/utils";

/** The cart caps a line at 999 pieces (contract, cart notes). */
export const MAX_QTY = 999;

/**
 * Quantity and "Add to cart" (owner's product spec). One element: on phones a bar fixed to the
 * bottom (in the bottom bar's place, above the iPhone home line), on desktop part of the info column.
 * Out of stock: both disabled, the button says so (SRS §7.2).
 * An approved trader's counter starts at the wholesale threshold, which is not a floor: fewer pieces
 * are allowed at the retail price, which the price block above says (contract: wholesale_hint).
 * The button is wired to the cart in the cart pull request.
 */
export function BuyBox({
  qty,
  onQtyChange,
  available,
}: {
  qty: number;
  onQtyChange: (qty: number) => void;
  available: boolean;
}) {
  const t = useTranslations("Product");
  const stepper =
    "grid size-10.5 place-items-center rounded-full text-fg transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary disabled:text-fg-muted disabled:hover:bg-transparent";

  return (
    <section
      aria-label={t("buyBar")}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] lg:static lg:mt-6 lg:border-0 lg:p-0"
    >
      <div className="mx-auto flex max-w-lg items-center gap-3 lg:max-w-none">
        <div
          className={cn(
            "flex h-10.5 shrink-0 items-center rounded-full border border-control-border",
            !available && "border-transparent bg-border text-fg-muted",
          )}
        >
          <button type="button" onClick={() => onQtyChange(qty - 1)} disabled={!available || qty <= 1} aria-label={t("decrease")} className={stepper}>
            <Minus className="size-4" aria-hidden />
          </button>
          <QtyInput qty={qty} onQtyChange={onQtyChange} disabled={!available} label={t("quantity")} />
          <button
            type="button"
            onClick={() => onQtyChange(qty + 1)}
            disabled={!available || qty >= MAX_QTY}
            aria-label={t("increase")}
            className={stepper}
          >
            <Plus className="size-4" aria-hidden />
          </button>
        </div>
        <button
          type="button"
          disabled={!available}
          className="inline-flex h-10.5 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-on-primary transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:bg-border disabled:text-fg-muted"
        >
          {available ? <ShoppingCart className="size-5" aria-hidden /> : null}
          {available ? t("addToCart") : t("unavailable")}
        </button>
      </div>
    </section>
  );
}

/**
 * The quantity, typed by hand as well as with the buttons (owner's decision). Digits only (Latin or
 * Arabic-Indic, shown Latin), 1 to MAX_QTY. A valid number counts while typing, so the price above
 * follows; an empty or 0 field goes back to the last quantity when the field is left.
 */
function QtyInput({ qty, onQtyChange, disabled, label }: { qty: number; onQtyChange: (qty: number) => void; disabled: boolean; label: string }) {
  // What is being typed; null when the field shows the quantity itself.
  const [draft, setDraft] = useState<string | null>(null);

  const change = (raw: string) => {
    const digits = raw
      .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
      .replace(/\D/g, "")
      .slice(0, String(MAX_QTY).length);
    setDraft(digits);
    const value = Number(digits);
    if (value >= 1) onQtyChange(Math.min(value, MAX_QTY));
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      autoComplete="off"
      aria-label={label}
      value={draft ?? String(qty)}
      onChange={(event) => change(event.target.value)}
      onFocus={(event) => event.target.select()}
      onBlur={() => setDraft(null)}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
      }}
      disabled={disabled}
      dir="ltr"
      className="w-10 bg-transparent text-center text-base font-bold tabular-nums outline-none focus-visible:rounded-md focus-visible:ring-2 focus-visible:ring-primary disabled:text-fg-muted"
    />
  );
}
