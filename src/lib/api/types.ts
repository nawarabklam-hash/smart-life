import type { components, operations } from "./schema";

/**
 * Short names for types generated from openapi.yaml (schema.d.ts is generated: run `npm run gen:api`).
 * Never write API types by hand: add an alias here instead.
 */
type Schemas = components["schemas"];

export type ApiErrorBody = Schemas["Error"];
export type ErrorCode = Schemas["ErrorCode"];
export type PaginationMeta = Schemas["PaginationMeta"];
export type Money = Schemas["Money"];
export type Locale = Schemas["Locale"];

/** Single response: `{ data }`. */
export type ItemResponse<T> = { data: T };
/** List response: `{ data, meta: { page, per_page, total } }`. */
export type ListResponse<T> = { data: T[]; meta: PaginationMeta };

/* Catalog (store). */
export type Image = Schemas["Image"];
export type Syp = Schemas["Syp"];
export type PriceType = Schemas["PriceType"];
export type PaymentMethod = Schemas["PaymentMethod"];
/**
 * TEMPORARY: `coming_soon` is BACKEND_REQUESTS.md, item 3, until openapi.yaml has it. True only while the
 * whole product has run out and the owner marked it as on its way.
 */
type ComingSoon = { coming_soon?: boolean };
export type ProductCard = Schemas["ProductCard"] & ComingSoon;
export type BarcodeMatch = Schemas["BarcodeMatch"];
export type ProductDetail = Omit<Schemas["ProductDetail"], "similar"> & ComingSoon & { similar: ProductCard[] };
export type ProductImage = Schemas["ProductImage"];
export type OptionTypeView = Schemas["OptionTypeView"];
export type VariantView = Schemas["VariantView"];
export type CategorySummary = Schemas["CategorySummary"];
export type CategoryNode = Schemas["CategoryNode"];
export type CategoryPage = Schemas["CategoryPage"];
export type BrandSummary = Schemas["BrandSummary"];
export type BrandPage = Schemas["BrandPage"];
export type Home = Schemas["Home"];
/**
 * A customer review the owner added in the panel: a picture, a text, or both.
 * TEMPORARY: `city` and `product` are BACKEND_REQUESTS.md, item 2, until openapi.yaml has them.
 */
export type Testimonial = Schemas["Testimonial"] & {
  city?: string | null;
  product?: { slug: string; name: string; image: Image | null } | null;
};
export type SitemapEntry = Schemas["SitemapEntry"];
/** GET /sitemap's `data`: the public products, categories, brands and pages (slug + updated_at). */
export type SitemapData = operations["getSitemap"]["responses"][200]["content"]["application/json"]["data"];
export type Banner = Schemas["Banner"];
export type Facets = Schemas["Facets"];

/* Cart (store). */
export type Cart = Schemas["Cart"];
export type CartLine = Schemas["CartLine"];
export type CartItemInput = Schemas["CartItemInput"];

/* Checkout and orders (store). */
export type Address = Schemas["Address"];
export type Governorate = Schemas["Governorate"];
export type District = Schemas["District"];
export type PaymentInfo = Schemas["PaymentInfo"];
export type Quote = Schemas["Quote"];
export type QuoteRequest = Schemas["QuoteRequest"];
export type Order = Schemas["Order"];
export type OrderSummary = Schemas["OrderSummary"];
export type OrderStatus = Schemas["OrderStatus"];
export type OrderItem = Schemas["OrderItem"];
export type OrderTimelineEntry = Schemas["OrderTimelineEntry"];
export type ReceiptView = Schemas["ReceiptView"];
