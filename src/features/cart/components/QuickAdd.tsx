"use client";

import { Check, LoaderCircle, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useAddToCart } from "../hooks";

/**
 * The "+" on a product card (T18R decision 2): adds one piece of `quick_add_variant_id`, the
 * product's only active combination, without opening the product. A tick for a moment once added.
 * Products with options have no "+" (the server sends null): their options are picked on the page.
 */
export function QuickAdd({ variantId, productName }: { variantId: number; productName: string }) {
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
    // Owner, 2026-12-22: a 40px circle on phones (44px on desktop), always a 44px area to press.
    <button
      type="button"
      onClick={onClick}
      aria-label={t("quickAdd", { name: productName })}
      className="group/add pointer-events-auto grid size-11 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <span className="grid size-10 place-items-center rounded-full bg-surface text-primary shadow-header transition-[background-color,scale] group-hover/add:bg-brand-soft group-active/add:scale-94 motion-reduce:transition-none lg:size-11 dark:shadow-header-dark">
        {pending ? (
          <LoaderCircle className="size-5 animate-spin motion-reduce:animate-none" aria-hidden />
        ) : added ? (
          <Check className="size-5" aria-hidden />
        ) : (
          <Plus className="size-5" strokeWidth={2.5} aria-hidden />
        )}
      </span>
    </button>
  );
}
