import type { OptionTypeView, ProductDetail, VariantView } from "@/lib/api/types";

/*
 * Pure helpers for the product page: variants (SRS §2.5) and images (SRS §2.6).
 * No prices are computed here: each variant carries its own from the server.
 */

/**
 * What the interactive top of the page needs. Whatever goes to a client component is sent again as
 * data next to the HTML, so the long description and the similar products stay on the server.
 */
export type ViewProduct = Pick<
  ProductDetail,
  "name" | "brand" | "model_number" | "images" | "option_types" | "variants" | "wholesale_min_qty"
>;

export function viewProduct(product: ProductDetail): ViewProduct {
  const { name, brand, model_number, images, option_types, variants, wholesale_min_qty } = product;
  return { name, brand, model_number, images, option_types, variants, wholesale_min_qty };
}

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
function swapValue(product: ViewProduct, current: VariantView, type: OptionTypeView, valueId: number): number[] {
  return product.option_types.map((each) => (each.id === type.id ? valueId : valueIn(current, each))).filter((id): id is number => id !== undefined);
}

export type ValueState = {
  /** The combination of this value with the other current choices is missing or unavailable: drawn crossed out. */
  crossed: boolean;
  /** No available variant has this value at all: it cannot be chosen (SRS §2.5, "disabled, not chosen"). */
  disabled: boolean;
};

export function valueState(product: ViewProduct, current: VariantView, type: OptionTypeView, valueId: number): ValueState {
  const exact = variantWith(product.variants, swapValue(product, current, type, valueId));
  const anyAvailable = product.variants.some((variant) => variant.is_available && variant.value_ids.includes(valueId));
  return { crossed: !exact?.is_available, disabled: !anyAvailable };
}

/**
 * The variant after the customer picks `valueId`: the same choices with that value when it is
 * available, else the first available variant with that value (so a crossed value still leads
 * somewhere sellable), else unchanged.
 */
export function pickValue(product: ViewProduct, current: VariantView, type: OptionTypeView, valueId: number): VariantView {
  const exact = variantWith(product.variants, swapValue(product, current, type, valueId));
  if (exact?.is_available) return exact;
  return product.variants.find((variant) => variant.is_available && variant.value_ids.includes(valueId)) ?? current;
}

/**
 * Every picture shows, in the panel's order, the cover first (owner's decision, replacing SRS §2.6's
 * "only the chosen colour's pictures"). When the customer picks a combination the gallery moves to
 * the first picture of one of its values (its colour); null when none of its values has a picture,
 * and the gallery then stays where it is.
 */
export function firstImageFor(product: ViewProduct, variant: VariantView): number | null {
  return product.images.find((image) => image.option_value_id != null && variant.value_ids.includes(image.option_value_id))?.id ?? null;
}

/** The colour name for picture alt texts ("iPhone 15 Pro, Black"): the value a picture belongs to. */
export function valueName(product: ViewProduct, valueId: number | null | undefined): string | null {
  if (valueId == null) return null;
  for (const type of product.option_types) {
    const value = type.values.find((each) => each.id === valueId);
    if (value) return value.name;
  }
  return null;
}
