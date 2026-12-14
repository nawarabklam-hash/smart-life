import { z } from "zod";
import type { components } from "@/lib/api/schema";

type Schemas = components["schemas"];
export type AdminCategory = Schemas["AdminCategory"];
export type CategoryInput = Schemas["AdminCategoryInput"];

/*
 * The category form (SRS §6.6). Limits are the backend's CategoryRequest rules; messages are keys under
 * Categories.form.error. The server checks everything again and its 422 shows under the field.
 */
const pct = /^\d{1,2}(\.\d{1,2})?$/;

export const categoryFormSchema = z.object({
  name_ar: z.string().trim().min(1, "nameRequired").max(120, "tooLong"),
  name_en: z.string().trim().max(120, "tooLong"),
  // alpha_dash:ascii on the server: Latin letters, digits, dash and underscore. Empty: the server makes one.
  slug: z.union([z.literal(""), z.string().trim().max(140, "tooLong").regex(/^[A-Za-z0-9_-]+$/, "slugChars")]),
  parent_id: z.string(),
  // A path from POST /admin/uploads (purpose "category"), or "" for none.
  image_path: z.string(),
  is_visible: z.boolean(),
  wholesale_discount_pct: z.union([
    z.literal(""),
    z
      .string()
      .trim()
      .regex(pct, "wholesalePct")
      .refine((value) => Number(value) <= 90, "wholesalePct"),
  ]),
  wholesale_min_qty: z.union([z.literal(""), z.string().trim().regex(/^[1-9]\d{0,5}$/, "minQty")]),
  seo_title_ar: z.string().trim().max(255, "tooLong"),
  seo_title_en: z.string().trim().max(255, "tooLong"),
  seo_desc_ar: z.string().trim().max(500, "tooLong"),
  seo_desc_en: z.string().trim().max(500, "tooLong"),
});

export type CategoryForm = z.infer<typeof categoryFormSchema>;
export type CategoryFormField = keyof CategoryForm;

/** SEO lengths Google shows before cutting (owner's counters); the server allows more. */
export const SEO_TITLE_LIMIT = 60;
export const SEO_DESC_LIMIT = 160;

/** A link suggestion from the English name ("Wireless Headphones" -> "wireless-headphones"). */
export const slugFrom = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 140);

/** The wholesale fields need prices.manage (the owner): never sent, never shown without it. */
export const wholesaleFields: ReadonlySet<CategoryFormField> = new Set(["wholesale_discount_pct", "wholesale_min_qty"]);

export function emptyCategoryForm(parentId?: number): CategoryForm {
  return {
    name_ar: "",
    name_en: "",
    slug: "",
    parent_id: parentId ? String(parentId) : "",
    image_path: "",
    is_visible: true,
    wholesale_discount_pct: "",
    wholesale_min_qty: "",
    seo_title_ar: "",
    seo_title_en: "",
    seo_desc_ar: "",
    seo_desc_en: "",
  };
}

export function categoryToForm(category: AdminCategory): CategoryForm {
  return {
    name_ar: category.name_ar ?? "",
    name_en: category.name_en ?? "",
    slug: category.slug ?? "",
    parent_id: category.parent_id ? String(category.parent_id) : "",
    image_path: category.image_path ?? "",
    is_visible: category.is_visible ?? true,
    wholesale_discount_pct: category.wholesale_discount_pct ?? "",
    wholesale_min_qty: category.wholesale_min_qty ? String(category.wholesale_min_qty) : "",
    seo_title_ar: category.seo_title_ar ?? "",
    seo_title_en: category.seo_title_en ?? "",
    seo_desc_ar: category.seo_desc_ar ?? "",
    seo_desc_en: category.seo_desc_en ?? "",
  };
}

/** Form field and API field have the same names: a 422 lands under the field it names. */
export const isCategoryFormField = (field: string): field is CategoryFormField =>
  Object.hasOwn(emptyCategoryForm(), field);

const orNull = (value: string) => (value.trim() === "" ? null : value.trim());

/**
 * Form values to the request body; `fields` limits it (the changed ones on edit, no wholesale for
 * staff). An empty slug is left out: on create the server makes one from the name (the contract's
 * slug is never null), and the form refuses an empty slug on edit.
 */
export function formToInput(form: CategoryForm, fields: Iterable<CategoryFormField>): CategoryInput {
  const all: Required<CategoryInput> = {
    name_ar: form.name_ar.trim(),
    name_en: orNull(form.name_en),
    slug: form.slug.trim(),
    parent_id: form.parent_id ? Number(form.parent_id) : null,
    image_path: orNull(form.image_path),
    is_visible: form.is_visible,
    wholesale_discount_pct: orNull(form.wholesale_discount_pct),
    wholesale_min_qty: form.wholesale_min_qty ? Number(form.wholesale_min_qty) : null,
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
  return body as CategoryInput;
}

/** Top-level categories a category may move under: never itself, never when it has its own children. */
export function parentChoices(tree: AdminCategory[], self?: AdminCategory): AdminCategory[] {
  if (self?.children?.length) return [];
  return tree.filter((category) => category.id !== self?.id);
}

/** A category's id within the tree, with its parent (undefined for a top-level one). */
export function findCategory(tree: AdminCategory[], id: number): { category: AdminCategory; parent?: AdminCategory } | undefined {
  for (const top of tree) {
    if (top.id === id) return { category: top };
    const child = top.children?.find((c) => c.id === id);
    if (child) return { category: child, parent: top };
  }
  return undefined;
}
