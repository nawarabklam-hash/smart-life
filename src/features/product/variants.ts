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
  "name" | "brand" | "model_number" | "images" | "option_types" | "variants" | "wholesale_min_qty" | "coming_soon"
>;

export function viewProduct(product: ProductDetail): ViewProduct {
  const { name, brand, model_number, images, option_types, variants, wholesale_min_qty, coming_soon } = product;
  return { name, brand, model_number, images, option_types, variants, wholesale_min_qty, coming_soon };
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

/** REQ15: all image constraints must match. Stable sorting keeps the panel order within each group. */
export function imagesFor(images: ViewProduct["images"], valueIds: VariantView["value_ids"]) {
  return images
    .filter((image) => image.option_value_ids.every((id) => valueIds.includes(id)))
    .sort((a, b) => b.option_value_ids.length - a.option_value_ids.length);
}

/** Name the options depicted by this picture, in the same order as the pickers. */
export function imageAlt(product: ViewProduct, valueIds: number[]): string {
  const values = product.option_types.flatMap((type) =>
    type.values.filter((value) => valueIds.includes(value.id)).map((value) => value.name),
  );
  return [product.name, ...values].join(" – ");
}
