"use client";

import { CircleCheck, CircleX } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import { DiscountBadge, OldPrice, SypAmount, Usd } from "@/components/product/Price";
import type { OptionTypeView, ProductDetail, VariantView } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { imageKey, imagesFor, pickValue, valueName } from "../variants";
import { BuyBox } from "./BuyBox";
import { OptionPicker } from "./OptionPicker";
import { ProductGallery } from "./ProductGallery";

/**
 * The top of the product page (owner's product spec): pictures, then brand, name, model, price,
 * availability, options, quantity and "Add to cart", then `details` (payment, warranty: rendered on
 * the server). Picking an option swaps price, discount, availability and pictures at once and puts
 * the combination in the address (`?variant=`) without reloading. Phones: one column. Desktop: the
 * pictures at the start (55%), the info column at the end, sticky while the pictures scroll.
 */
export function ProductView({ product, initialVariantId, details }: { product: ProductDetail; initialVariantId: number; details: ReactNode }) {
  const t = useTranslations("Product");
  const [variant, setVariant] = useState<VariantView>(() => product.variants.find((each) => each.id === initialVariantId) ?? product.variants[0]);
  const minQty = variant.price_type === "wholesale" ? (product.wholesale_min_qty ?? null) : null;
  const [qty, setQty] = useState(minQty ?? 1);

  const pick = (type: OptionTypeView, valueId: number) => {
    const next = pickValue(product, variant, type, valueId);
    if (next.id === variant.id) return;
    setVariant(next);
    // The address names the combination (shareable, SRS §2.7), replacing the entry so Back leaves the page.
    const url = new URL(window.location.href);
    url.searchParams.set("variant", String(next.id));
    window.history.replaceState(window.history.state, "", url);
  };

  const images = imagesFor(product, variant);
  // "iPhone 15 Pro, Black": the picture's own colour, or the chosen one for a general picture.
  const chosenColour = product.option_types.find((type) => type.display === "swatch");
  const chosenColourName = chosenColour ? valueName(product, chosenColour.values.find((value) => variant.value_ids.includes(value.id))?.id) : null;
  const alts = images.map((image) => [product.name, valueName(product, image.option_value_id) ?? chosenColourName].filter(Boolean).join("، "));

  return (
    <div className="lg:grid lg:grid-cols-[11fr_9fr] lg:items-start lg:gap-10">
      <div className="px-4 lg:px-0">
        <ProductGallery key={imageKey(product, variant)} images={images} alts={alts} />
      </div>

      <div className="mt-5 px-4 lg:sticky lg:top-32 lg:mt-0 lg:px-0">
        {product.brand ? <p className="text-[11px] font-medium text-fg-muted lg:text-sm">{product.brand.name}</p> : null}
        <h1 className="mt-0.5 text-base/6 font-bold lg:text-2xl/9">{product.name}</h1>
        {product.model_number ? <p className="mt-0.5 text-[11px] text-fg-muted lg:text-sm">{t("model", { model: product.model_number })}</p> : null}

        <PriceBlock variant={variant} minQty={minQty} />

        <p className={cn("mt-3 flex items-center gap-1.5 text-sm font-bold", variant.is_available ? "text-success" : "text-danger")}>
          {variant.is_available ? <CircleCheck className="size-4.5" aria-hidden /> : <CircleX className="size-4.5" aria-hidden />}
          {variant.is_available ? t("available") : t("unavailable")}
        </p>

        {product.option_types.length > 0 ? (
          <div className="mt-5 border-t border-border pt-5">
            <OptionPicker product={product} current={variant} onPick={pick} />
          </div>
        ) : null}

        <BuyBox qty={qty} onQtyChange={setQty} available={variant.is_available} minQty={minQty} />

        <div className="mt-5 border-t border-border pt-4">{details}</div>
      </div>
    </div>
  );
}

/**
 * Retail: the price, the old one struck through and the "-10%" badge, then pounds. Wholesale
 * (approved trader, decided by the server's `price_type`): the price with a "Wholesale price" badge,
 * then pounds and the wholesale threshold. Never a struck price for wholesale (the server sends none).
 */
function PriceBlock({ variant, minQty }: { variant: VariantView; minQty: number | null }) {
  const t = useTranslations("Product");
  const wholesale = variant.price_type === "wholesale";

  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <Usd value={variant.price} className="text-[22px]/8 font-bold" />
        {wholesale ? (
          <span className="rounded-md bg-brand-soft px-2 py-0.5 text-xs font-bold text-primary-on-soft">{t("wholesale")}</span>
        ) : (
          <>
            {variant.compare_at_price ? <OldPrice value={variant.compare_at_price} className="text-sm" /> : null}
            {variant.discount_pct ? <DiscountBadge pct={variant.discount_pct} /> : null}
          </>
        )}
      </div>
      <p className="mt-0.5 text-xs text-fg-muted">
        <SypAmount value={variant.price_syp} />
        {wholesale && minQty ? (
          <>
            {variant.price_syp ? <span aria-hidden> · </span> : null}
            {t("wholesaleFrom", { count: minQty })}
          </>
        ) : null}
      </p>
    </div>
  );
}
