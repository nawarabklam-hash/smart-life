"use client";

import { CircleCheck, CircleX, Info } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import { DiscountBadge, OldPrice, SypAmount, Usd } from "@/components/product/Price";
import type { Money, OptionTypeView, ProductDetail, Syp, VariantView } from "@/lib/api/types";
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
 * pictures at the start (up to 560px, as wide as they are drawn, so a short screen leaves no gap), the info column filling the rest, 56px after them;
 * both stay under the header (72px row + 52px category row + 16px) while the page scrolls.
 */
/** Each combination's public retail price, by variant id: sent only when an approved trader is looking. */
export type RetailPrices = Record<number, { price: Money; price_syp?: Syp }>;

export function ProductView({
  product,
  initialVariantId,
  retailPrices,
  details,
}: {
  product: ProductDetail;
  initialVariantId: number;
  retailPrices: RetailPrices | null;
  details: ReactNode;
}) {
  const t = useTranslations("Product");
  const [variant, setVariant] = useState<VariantView>(() => product.variants.find((each) => each.id === initialVariantId) ?? product.variants[0]);
  const minQty = variant.price_type === "wholesale" ? (product.wholesale_min_qty ?? null) : null;
  const [qty, setQty] = useState(minQty ?? 1);

  // Until the customer picks an option the cover leads the pictures (owner's decision). A shared link
  // to another combination (`?variant=`) counts as picked: its colour's pictures lead.
  const [picked, setPicked] = useState(initialVariantId !== product.display_variant_id);

  const pick = (type: OptionTypeView, valueId: number) => {
    const next = pickValue(product, variant, type, valueId);
    if (next.id === variant.id) return;
    setVariant(next);
    setPicked(true);
    // The address names the combination (shareable, SRS §2.7), replacing the entry so Back leaves the page.
    const url = new URL(window.location.href);
    url.searchParams.set("variant", String(next.id));
    window.history.replaceState(window.history.state, "", url);
  };

  const images = imagesFor(product, variant, !picked);
  // "iPhone 15 Pro, Black": the picture's own colour, or the chosen one for a general picture.
  const chosenColour = product.option_types.find((type) => type.display === "swatch");
  const chosenColourName = chosenColour ? valueName(product, chosenColour.values.find((value) => variant.value_ids.includes(value.id))?.id) : null;
  const alts = images.map((image) => [product.name, valueName(product, image.option_value_id) ?? chosenColourName].filter(Boolean).join("، "));

  return (
    <div className="lg:grid lg:grid-cols-[auto_minmax(0,1fr)] lg:items-start lg:gap-x-14">
      <div className="px-4 lg:sticky lg:top-35 lg:px-0">
        <ProductGallery key={`${imageKey(product, variant)}-${picked}`} images={images} alts={alts} />
      </div>

      <div className="mt-5 px-4 lg:sticky lg:top-35 lg:mt-0 lg:px-0">
        {product.brand ? <p className="text-[11px] font-medium text-fg-muted lg:text-sm">{product.brand.name}</p> : null}
        <h1 className="mt-0.5 text-base/6 font-bold lg:text-2xl/9">{product.name}</h1>
        {product.model_number ? <p className="mt-0.5 text-[11px] text-fg-muted lg:text-sm">{t("model", { model: product.model_number })}</p> : null}

        <PriceBlock variant={variant} minQty={minQty} qty={qty} retail={retailPrices?.[variant.id] ?? null} />

        <p className={cn("mt-3 flex items-center gap-1.5 text-sm font-bold", variant.is_available ? "text-success" : "text-danger")}>
          {variant.is_available ? <CircleCheck className="size-4.5" aria-hidden /> : <CircleX className="size-4.5" aria-hidden />}
          {variant.is_available ? t("available") : t("unavailable")}
        </p>

        {product.option_types.length > 0 ? (
          <div className="mt-5 border-t border-border pt-5">
            <OptionPicker product={product} current={variant} onPick={pick} />
          </div>
        ) : null}

        <BuyBox qty={qty} onQtyChange={setQty} available={variant.is_available} />

        <div className="mt-5 border-t border-border pt-4">{details}</div>
      </div>
    </div>
  );
}

/**
 * Retail: the price, the old one struck through and the "-10%" badge, then pounds. Wholesale
 * (approved trader, decided by the server's `price_type`): the price with a blue "Wholesale price"
 * badge, pounds, then the condition "Wholesale price for 3 pieces and more". Never a struck price for
 * wholesale (the server sends none). Below the threshold (owner's decision): the retail price with a
 * grey "Retail price" badge and "Go up to 3 pieces for the wholesale price ($1,090)"; at the
 * threshold everything comes back. Without the retail figures (they failed to load) the wholesale
 * price stays, with the same "go up to" line.
 */
function PriceBlock({ variant, minQty, qty, retail }: { variant: VariantView; minQty: number | null; qty: number; retail: RetailPrices[number] | null }) {
  const t = useTranslations("Product");
  const wholesale = variant.price_type === "wholesale";
  const belowMin = wholesale && minQty !== null && qty < minQty;
  const showRetail = belowMin && retail !== null;
  const shown = showRetail ? retail : variant;

  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <Usd value={shown.price} className="text-[22px]/8 font-bold" />
        {wholesale ? (
          <span
            className={cn(
              "rounded-md px-2 py-0.5 text-xs font-bold",
              showRetail ? "bg-surface-muted text-fg" : "bg-brand-soft text-primary-on-soft",
            )}
          >
            {showRetail ? t("retail") : t("wholesale")}
          </span>
        ) : (
          <>
            {variant.compare_at_price ? <OldPrice value={variant.compare_at_price} className="text-sm" /> : null}
            {variant.discount_pct ? <DiscountBadge pct={variant.discount_pct} /> : null}
          </>
        )}
      </div>
      {shown.price_syp ? (
        <p className="mt-0.5 text-xs text-fg-muted">
          <SypAmount value={shown.price_syp} long />
        </p>
      ) : null}
      {wholesale && minQty ? (
        <p className="mt-2 flex items-start gap-1.5 text-[13px]/5 text-fg-muted" aria-live="polite">
          <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          <span>
            {belowMin
              ? t.rich("upToWholesale", { count: minQty, price: () => <Usd value={variant.price} /> })
              : t("wholesaleFrom", { count: minQty })}
          </span>
        </p>
      ) : null}
    </div>
  );
}
