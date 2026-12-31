import { z } from "zod";
import type { components, paths } from "@/lib/api/schema";

type Schemas = components["schemas"];
/** TEMPORARY: `coming_soon` is BACKEND_REQUESTS.md, item 3, until openapi.yaml has it. */
type ComingSoon = { coming_soon?: boolean };
export type AdminProductListItem = Schemas["AdminProductListItem"] & ComingSoon;
export type AdminProductDetail = Schemas["AdminProductDetail"] & ComingSoon;
export type ProductInput = Schemas["AdminProductInput"] & ComingSoon;
export type MissingRequirement = Schemas["MissingRequirement"];
export type AdminProductImage = Schemas["AdminProductImage"];
export type AdminCategory = Schemas["AdminCategory"];
export type AdminBrand = Schemas["AdminBrand"];
/** GET /admin/products: the page and, in meta, the tab counts (REQ8). */
export type ProductsList = paths["/admin/products"]["get"]["responses"][200]["content"]["application/json"];
export type ProductCounts = ProductsList["meta"]["counts"];

/** The contract's admin page size limit. */
export const PRODUCTS_PER_PAGE = 25;

/* ───────────── List filters (SRS §6.5), in the URL with the API's own param names ───────────── */

export type ProductsQuery = {
  q?: string;
  category_id?: number;
  brand_id?: number;
  is_visible?: boolean;
  is_available?: boolean;
  pending_pricing?: boolean;
  incomplete?: boolean;
  page: number;
};

const flags = ["is_visible", "is_available", "pending_pricing", "incomplete"] as const;
const ids = ["category_id", "brand_id"] as const;

export function parseProductsQuery(searchParams: Record<string, string | string[] | undefined>): ProductsQuery {
  const first = (key: string) => {
    const value = searchParams[key];
    return Array.isArray(value) ? value[0] : value;
  };
  const query: ProductsQuery = {
    q: z.string().trim().min(1).max(80).optional().catch(undefined).parse(first("q")),
    page: z.coerce.number().int().min(1).catch(1).parse(first("page") ?? 1),
  };
  for (const key of ids) {
    const value = first(key);
    if (value && /^[1-9]\d{0,9}$/.test(value)) query[key] = Number(value);
  }
  for (const key of flags) {
    const value = first(key);
    if (value === "1") query[key] = true;
    else if (value === "0") query[key] = false;
  }
  return query;
}

/** The list URL: empty values left out, page 1 is the default. Booleans travel as 1 / 0. */
export function productsHref(query: Partial<ProductsQuery>): string {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  for (const key of ids) if (query[key]) params.set(key, String(query[key]));
  for (const key of flags) if (query[key] !== undefined) params.set(key, query[key] ? "1" : "0");
  if (query.page && query.page > 1) params.set("page", String(query.page));
  const search = params.toString();
  return search ? `/admin/products?${search}` : "/admin/products";
}

export const isFiltered = (query: ProductsQuery) =>
  Boolean(query.q) || ids.some((key) => query[key] !== undefined) || flags.some((key) => query[key] !== undefined);

/* ───────────── Categories for the picker ───────────── */

/**
 * Where a product may go (SRS §6.5; the backend requires the lowest level): every sub-category, and
 * every top-level category without sub-categories. A parent with sub-categories becomes a group label.
 */
export type CategoryChoice = { group?: AdminCategory; options: AdminCategory[] };

export function categoryChoices(tree: AdminCategory[]): CategoryChoice[] {
  return tree.map((top) => (top.children?.length ? { group: top, options: top.children } : { options: [top] }));
}

/* ───────────── The product form (basics, description, wholesale, SEO) ───────────── */

/** A video link as it is saved: "youtu.be/x" and "http://..." become https, as people paste them. */
const videoUrl = (value: string) => {
  const url = value.trim();
  return url === "" ? "" : `https://${url.replace(/^https?:\/\//i, "")}`;
};

/*
 * Limits are the backend's ProductRequest rules; messages are keys under Products.form.error.
 * The server checks everything again and its 422 shows under the field.
 */
export const productFormSchema = z.object({
  category_id: z.string().min(1, "categoryRequired"),
  brand_id: z.string(),
  name_ar: z.string().trim().min(1, "nameRequired").max(200, "tooLong"),
  name_en: z.string().trim().max(200, "tooLong"),
  // alpha_dash:ascii on the server. Empty on create: the server makes one from the English name.
  slug: z.union([z.literal(""), z.string().trim().max(220, "tooLong").regex(/^[A-Za-z0-9_-]+$/, "slugChars")]),
  model_number: z.string().trim().max(80, "tooLong"),
  // Optional (owner, 2026-12-30): a video about the product, on YouTube or any other site.
  video_url: z
    .string()
    .trim()
    .refine((value) => videoUrl(value).length <= 255, "tooLong")
    .refine((value) => value === "" || /^https:\/\/[^\s/$.?#]+\.[^\s]+$/i.test(videoUrl(value)), "videoUrl"),
  warranty_ar: z.string().trim().max(120, "tooLong"),
  warranty_en: z.string().trim().max(120, "tooLong"),
  description_ar: z.string().max(65000, "tooLong"),
  description_en: z.string().max(65000, "tooLong"),
  is_featured: z.boolean(),
  is_offer: z.boolean(),
  coming_soon: z.boolean(),
  wholesale_excluded: z.boolean(),
  wholesale_min_qty: z.union([z.literal(""), z.string().trim().regex(/^[1-9]\d{0,5}$/, "minQty")]),
  seo_title_ar: z.string().trim().max(255, "tooLong"),
  seo_title_en: z.string().trim().max(255, "tooLong"),
  seo_desc_ar: z.string().trim().max(500, "tooLong"),
  seo_desc_en: z.string().trim().max(500, "tooLong"),
});

export type ProductForm = z.infer<typeof productFormSchema>;
export type ProductFormField = keyof ProductForm;

/** Fields only `prices.manage` may send or see (else the whole request is a 403). */
export const wholesaleFields: ReadonlySet<ProductFormField> = new Set(["wholesale_excluded", "wholesale_min_qty"]);

export const emptyProductForm: ProductForm = {
  category_id: "",
  brand_id: "",
  name_ar: "",
  name_en: "",
  slug: "",
  model_number: "",
  video_url: "",
  warranty_ar: "",
  warranty_en: "",
  description_ar: "",
  description_en: "",
  is_featured: false,
  is_offer: false,
  coming_soon: false,
  wholesale_excluded: false,
  wholesale_min_qty: "",
  seo_title_ar: "",
  seo_title_en: "",
  seo_desc_ar: "",
  seo_desc_en: "",
};

export function productToForm(product: AdminProductDetail): ProductForm {
  return {
    category_id: product.category_id ? String(product.category_id) : "",
    brand_id: product.brand_id ? String(product.brand_id) : "",
    name_ar: product.name_ar ?? "",
    name_en: product.name_en ?? "",
    slug: product.slug ?? "",
    model_number: product.model_number ?? "",
    video_url: product.video_url ?? "",
    warranty_ar: product.warranty_ar ?? "",
    warranty_en: product.warranty_en ?? "",
    description_ar: product.description_ar ?? "",
    description_en: product.description_en ?? "",
    is_featured: product.is_featured ?? false,
    is_offer: product.is_offer ?? false,
    coming_soon: product.coming_soon ?? false,
    wholesale_excluded: product.wholesale_excluded ?? false,
    wholesale_min_qty: product.wholesale_min_qty ? String(product.wholesale_min_qty) : "",
    seo_title_ar: product.seo_title_ar ?? "",
    seo_title_en: product.seo_title_en ?? "",
    seo_desc_ar: product.seo_desc_ar ?? "",
    seo_desc_en: product.seo_desc_en ?? "",
  };
}

/** Form field and API field have the same names: a 422 lands under the field it names. */
export const isProductFormField = (field: string): field is ProductFormField => Object.hasOwn(emptyProductForm, field);

const orNull = (value: string) => (value.trim() === "" ? null : value.trim());

/**
 * Form values to the request body, limited to `fields` (the changed ones on edit). An empty slug is
 * left out: on create the server makes one, and the form refuses an empty slug on edit.
 */
export function formToInput(form: ProductForm, fields: Iterable<ProductFormField>): ProductInput {
  const all: Record<ProductFormField, unknown> = {
    category_id: Number(form.category_id),
    brand_id: form.brand_id === "" ? null : Number(form.brand_id),
    name_ar: form.name_ar.trim(),
    name_en: orNull(form.name_en),
    slug: form.slug.trim(),
    model_number: orNull(form.model_number),
    video_url: orNull(videoUrl(form.video_url)),
    warranty_ar: orNull(form.warranty_ar),
    warranty_en: orNull(form.warranty_en),
    description_ar: orNull(form.description_ar),
    description_en: orNull(form.description_en),
    is_featured: form.is_featured,
    is_offer: form.is_offer,
    coming_soon: form.coming_soon,
    wholesale_excluded: form.wholesale_excluded,
    wholesale_min_qty: form.wholesale_min_qty === "" ? null : Number(form.wholesale_min_qty),
    seo_title_ar: orNull(form.seo_title_ar),
    seo_title_en: orNull(form.seo_title_en),
    seo_desc_ar: orNull(form.seo_desc_ar),
    seo_desc_en: orNull(form.seo_desc_en),
  };
  const body: Record<string, unknown> = {};
  for (const field of fields) {
    if (field === "slug" && all.slug === "") continue;
    body[field] = all[field];
  }
  return body as ProductInput;
}

/* ───────────── Quick brand (owner's decision: add a brand without leaving the product) ───────────── */

export const quickBrandSchema = z.object({
  name_ar: z.string().trim().min(1, "nameRequired").max(120, "tooLong"),
  name_en: z.string().trim().max(120, "tooLong"),
});

export type QuickBrandForm = z.infer<typeof quickBrandSchema>;

/** "New option type" from the product's options (owner's request, like the quick brand). Limits are the backend's. */
export const quickTypeSchema = z.object({
  name_ar: z.string().trim().min(1, "nameRequired").max(60, "tooLong"),
  name_en: z.string().trim().max(60, "tooLong"),
  display: z.enum(["swatch", "button"]),
});

export type QuickTypeForm = z.infer<typeof quickTypeSchema>;
