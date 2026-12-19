import type { OptionTypeView, ProductDetail, ProductImage, VariantView } from "@/lib/api/types";

/*
 * Pure helpers for the product page: variants (SRS §2.5) and images (SRS §2.6).
 * No prices are computed here: each variant carries its own from the server.
 */

/**
 * The variant the page opens on: the one in `?variant=` when the product has it (a barcode match
 * opens on that combination, even unavailable, SRS §2.7), else the server's `display_variant_id`.
 */
export function initialVariant(product: ProductDetail, requested: string | string[] | undefined): VariantView {
  const id = typeof requested === "string" && /^\d+$/.test(requested) ? Number(requested) : null;
  return (
    product.variants.find((variant) => variant.id === id) ??
    product.variants.find((variant) => variant.id === product.display_variant_id) ??
    product.variants[0]
  );
}

/** The value the variant has in that option type (each active variant has one per type). */
export function valueIn(variant: VariantView, type: OptionTypeView): number | undefined {
  return type.values.find((value) => variant.value_ids.includes(value.id))?.id;
}

/** The variant with exactly these values (one per type), if the product sells it. */
function variantWith(variants: VariantView[], valueIds: number[]): VariantView | undefined {
  return variants.find((variant) => valueIds.every((id) => variant.value_ids.includes(id)));
}

/** The current values with `valueId` in place of the one of its type. */
function swapValue(product: ProductDetail, current: VariantView, type: OptionTypeView, valueId: number): number[] {
  return product.option_types.map((each) => (each.id === type.id ? valueId : valueIn(current, each))).filter((id): id is number => id !== undefined);
}

export type ValueState = {
  /** The combination of this value with the other current choices is missing or unavailable: drawn crossed out. */
  crossed: boolean;
  /** No available variant has this value at all: it cannot be chosen (SRS §2.5, "disabled, not chosen"). */
  disabled: boolean;
};

export function valueState(product: ProductDetail, current: VariantView, type: OptionTypeView, valueId: number): ValueState {
  const exact = variantWith(product.variants, swapValue(product, current, type, valueId));
  const anyAvailable = product.variants.some((variant) => variant.is_available && variant.value_ids.includes(valueId));
  return { crossed: !exact?.is_available, disabled: !anyAvailable };
}

/**
 * The variant after the customer picks `valueId`: the same choices with that value when it is
 * available, else the first available variant with that value (so a crossed value still leads
 * somewhere sellable), else unchanged.
 */
export function pickValue(product: ProductDetail, current: VariantView, type: OptionTypeView, valueId: number): VariantView {
  const exact = variantWith(product.variants, swapValue(product, current, type, valueId));
  if (exact?.is_available) return exact;
  return product.variants.find((variant) => variant.is_available && variant.value_ids.includes(valueId)) ?? current;
}

/** Values that have their own pictures (a colour), across the product. */
function valuesWithImages(images: ProductImage[]): Set<number> {
  return new Set(images.map((image) => image.option_value_id).filter((id): id is number => id != null));
}

/**
 * The pictures for a variant (SRS §2.6): its colour's pictures first, then the general ones.
 * Pictures of the other colours are left out. A colour without pictures shows the general ones.
 * `coverFirst` (the page as it opens, before the customer picks an option, owner's decision): the
 * cover (the first picture in the panel's order) leads instead, when it shows with this variant
 * (general, or of its colour). A cover of another colour never leads.
 */
export function imagesFor(product: ProductDetail, variant: VariantView, coverFirst = false): ProductImage[] {
  const own = product.images.filter((image) => image.option_value_id != null && variant.value_ids.includes(image.option_value_id));
  const general = product.images.filter((image) => image.option_value_id == null);
  const ordered = [...own, ...general];
  const cover = product.images[0];
  if (!coverFirst || !cover || !ordered.includes(cover)) return ordered;
  return [cover, ...ordered.filter((image) => image !== cover)];
}

/**
 * Changes only when the pictured value changes (a new colour): the gallery is keyed by it, so it
 * goes back to the first picture then, and keeps its place when only the capacity changes.
 */
export function imageKey(product: ProductDetail, variant: VariantView): string {
  const pictured = valuesWithImages(product.images);
  return variant.value_ids.filter((id) => pictured.has(id)).join("-") || "general";
}

/** The colour name for picture alt texts ("iPhone 15 Pro, Black"): the value a picture belongs to. */
export function valueName(product: ProductDetail, valueId: number | null | undefined): string | null {
  if (valueId == null) return null;
  for (const type of product.option_types) {
    const value = type.values.find((each) => each.id === valueId);
    if (value) return value.name;
  }
  return null;
}
