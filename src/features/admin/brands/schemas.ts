import { z } from "zod";
import type { components } from "@/lib/api/schema";

type Schemas = components["schemas"];
export type AdminBrand = Schemas["AdminBrand"];
export type BrandInput = Schemas["AdminBrandInput"];

/*
 * The brand form (SRS §6.6). Limits are the backend's; messages are keys under Brands.form.error.
 * The server checks everything again and its 422 shows under the field.
 */
export const brandFormSchema = z.object({
  name_ar: z.string().trim().min(1, "nameRequired").max(120, "tooLong"),
  name_en: z.string().trim().max(120, "tooLong"),
  // alpha_dash:ascii on the server. Empty on create: the server makes one from the name.
  slug: z.union([z.literal(""), z.string().trim().max(140, "tooLong").regex(/^[A-Za-z0-9_-]+$/, "slugChars")]),
  logo_path: z.string(),
  is_visible: z.boolean(),
  seo_title_ar: z.string().trim().max(255, "tooLong"),
  seo_title_en: z.string().trim().max(255, "tooLong"),
  seo_desc_ar: z.string().trim().max(500, "tooLong"),
  seo_desc_en: z.string().trim().max(500, "tooLong"),
});

export type BrandForm = z.infer<typeof brandFormSchema>;
export type BrandFormField = keyof BrandForm;

export const emptyBrandForm: BrandForm = {
  name_ar: "",
  name_en: "",
  slug: "",
  logo_path: "",
  is_visible: true,
  seo_title_ar: "",
  seo_title_en: "",
  seo_desc_ar: "",
  seo_desc_en: "",
};

export function brandToForm(brand: AdminBrand): BrandForm {
  return {
    name_ar: brand.name_ar ?? "",
    name_en: brand.name_en ?? "",
    slug: brand.slug ?? "",
    logo_path: brand.logo_path ?? "",
    is_visible: brand.is_visible ?? true,
    seo_title_ar: brand.seo_title_ar ?? "",
    seo_title_en: brand.seo_title_en ?? "",
    seo_desc_ar: brand.seo_desc_ar ?? "",
    seo_desc_en: brand.seo_desc_en ?? "",
  };
}

/** No English name, or the Arabic one copied: the store's English pages would show Arabic. */
export const englishMissing = (brand: AdminBrand) => !brand.name_en?.trim() || brand.name_en.trim() === brand.name_ar?.trim();

/** The admin products list filtered on one brand (its own `brand_id` param). */
export const brandProductsHref = (id: number) => `/admin/products?brand_id=${id}`;

/** Form field and API field have the same names: a 422 lands under the field it names. */
export const isBrandFormField = (field: string): field is BrandFormField => Object.hasOwn(emptyBrandForm, field);

const orNull = (value: string) => (value.trim() === "" ? null : value.trim());

/**
 * Form values to the request body, limited to `fields` (the changed ones on edit). An empty slug is
 * left out: on create the server makes one (the contract's slug is never null), and the form refuses
 * an empty slug on edit. An empty logo is sent as null (no logo).
 */
export function formToInput(form: BrandForm, fields: Iterable<BrandFormField>): BrandInput {
  const all: Required<BrandInput> = {
    name_ar: form.name_ar.trim(),
    name_en: orNull(form.name_en),
    slug: form.slug.trim(),
    logo_path: orNull(form.logo_path),
    is_visible: form.is_visible,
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
  return body as BrandInput;
}
