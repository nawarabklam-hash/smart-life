"use client";

import { Minus, Plus, ShoppingCart } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

/** The cart caps a line at 999 pieces (contract, cart notes). */
export const MAX_QTY = 999;

/**
 * Quantity and "Add to cart" (owner's product spec). One element: on phones a bar fixed to the
 * bottom (in the bottom bar's place, above the iPhone home line), on desktop part of the info column.
 * Out of stock: both disabled, the button says so (SRS §7.2).
 * `minQty`: the approved trader's wholesale threshold on a wholesale price. It is where the counter
 * starts, not a floor: fewer pieces are allowed and are charged at the retail price, which the
 * hint under it says (contract: the cart's wholesale_hint).
 * The button is wired to the cart in the cart pull request.
 */
export function BuyBox({
  qty,
  onQtyChange,
  available,
  minQty,
}: {
  qty: number;
  onQtyChange: (qty: number) => void;
  available: boolean;
  minQty: number | null;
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
          <output aria-label={t("quantity")} aria-live="polite" className="min-w-8 text-center text-base font-bold tabular-nums">
            {qty}
          </output>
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
      {available && minQty && qty < minQty ? (
        <p className="mx-auto mt-2 max-w-lg text-xs text-fg-muted lg:max-w-none">{t("belowMin", { count: minQty })}</p>
      ) : null}
    </section>
  );
}
