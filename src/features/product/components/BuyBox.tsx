"use client";

import { Check, LoaderCircle, ShoppingCart } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { QtyStepper } from "@/components/ui/QtyStepper";
import { useAddToCart } from "@/features/cart/hooks";

/**
 * Quantity and "Add to cart" (owner's product spec). One element: on phones a bar fixed to the
 * bottom (in the bottom bar's place, above the iPhone home line), on desktop part of the info column.
 * Out of stock: both disabled, the button says so (SRS §7.2).
 * An approved trader's counter starts at the wholesale threshold, which is not a floor: fewer pieces
 * are allowed at the retail price, which the price block above says (contract: wholesale_hint).
 * Adding: the cart hook (account cart or the browser's), then "Added" on the button for a moment
 * and a short message with a link to the cart.
 */
export function BuyBox({
  variantId,
  qty,
  onQtyChange,
  available,
}: {
  variantId: number;
  qty: number;
  onQtyChange: (qty: number) => void;
  available: boolean;
}) {
  const t = useTranslations("Product");
  const { add, pending } = useAddToCart();
  const [added, setAdded] = useState(false);

  const onAdd = async () => {
    if (pending) return; // aria-disabled stops the mouse, not a second Enter
    if (await add(variantId, qty)) {
      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
    }
  };

  return (
    <section
      aria-label={t("buyBar")}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface px-4 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom,0px))] lg:static lg:mt-6 lg:border-0 lg:p-0"
    >
      <div className="mx-auto flex max-w-lg items-center gap-3 lg:max-w-none">
        <QtyStepper
          qty={qty}
          onChange={onQtyChange}
          disabled={!available}
          labels={{ quantity: t("quantity"), decrease: t("decrease"), increase: t("increase") }}
        />
        <button
          type="button"
          onClick={onAdd}
          disabled={!available}
          aria-disabled={pending || undefined}
          className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-on-primary transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:bg-border disabled:text-fg-muted aria-disabled:pointer-events-none"
        >
          {!available ? null : pending ? (
            <LoaderCircle className="size-5 animate-spin motion-reduce:animate-none" aria-hidden />
          ) : added ? (
            <Check className="size-5" aria-hidden />
          ) : (
            <ShoppingCart className="size-5" aria-hidden />
          )}
          {!available ? t("unavailable") : added ? t("added") : t("addToCart")}
        </button>
      </div>
    </section>
  );
}
