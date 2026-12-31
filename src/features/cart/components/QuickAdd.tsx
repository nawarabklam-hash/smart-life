"use client";

import { Check, LoaderCircle, ShoppingCart } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { buttonStyles } from "@/components/ui/button-styles";
import { useAddToCart } from "../hooks";

/**
 * "Add to cart" on a product card (T18R decision 2; a full button since 2026-12-31): adds one piece of `quick_add_variant_id`, the
 * product's only active combination, without opening the product. A tick for a moment once added.
 * Products with options do not have it (the server sends null): their options are picked on the page.
 */
export function QuickAdd({ variantId, productName, className }: { variantId: number; productName: string; className?: string }) {
  const t = useTranslations("Cart");
  const { add, pending } = useAddToCart();
  const [added, setAdded] = useState(false);

  const onClick = async () => {
    if (pending) return;
    if (await add(variantId, 1)) {
      setAdded(true);
      setTimeout(() => setAdded(false), 1500);
    }
  };

  return (
    <button type="button" onClick={onClick} className={buttonStyles({ className })}>
      {pending ? (
        <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />
      ) : added ? (
        <Check className="size-4" aria-hidden />
      ) : (
        <ShoppingCart className="size-4" aria-hidden />
      )}
      {t(added ? "added" : "quickAdd")}
      <span className="sr-only">: {productName}</span>
    </button>
  );
}
