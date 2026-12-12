import { z } from "zod";
import type { components } from "@/lib/api/schema";

type Schemas = components["schemas"];
export type AdminPage = Schemas["AdminPage"];
export type PageInput = Schemas["AdminPageInput"];
export type PageKey = Schemas["PageKey"];

/** The four static pages (SRS §6.11), in the store footer's order. */
export const pageKeys = ["about", "contact", "warranty", "terms"] as const satisfies readonly PageKey[];

export const isPageKey = (key: string): key is PageKey => (pageKeys as readonly string[]).includes(key);

/*
 * The page form. Limits are the backend's PageRequest: titles up to 150, content up to 200,000
 * characters of HTML, SEO title 255 and description 500. Arabic title and content are required.
 * Messages are keys under Pages.form.error; the server checks again and its 422 shows under the field.
 */
export const pageFormSchema = z.object({
  title_ar: z.string().trim().min(1, "titleRequired").max(150, "tooLong"),
  title_en: z.string().trim().max(150, "tooLong"),
  content_ar: z.string().min(1, "contentRequired").max(200_000, "contentTooLong"),
  content_en: z.string().max(200_000, "contentTooLong"),
  seo_title_ar: z.string().trim().max(255, "tooLong"),
  seo_title_en: z.string().trim().max(255, "tooLong"),
  seo_desc_ar: z.string().trim().max(500, "tooLong"),
  seo_desc_en: z.string().trim().max(500, "tooLong"),
});

export type PageForm = z.infer<typeof pageFormSchema>;
export type PageFormField = keyof PageForm;

export function pageToForm(page: AdminPage): PageForm {
  return {
    title_ar: page.title_ar ?? "",
    title_en: page.title_en ?? "",
    content_ar: page.content_ar ?? "",
    content_en: page.content_en ?? "",
    seo_title_ar: page.seo_title_ar ?? "",
    seo_title_en: page.seo_title_en ?? "",
    seo_desc_ar: page.seo_desc_ar ?? "",
    seo_desc_en: page.seo_desc_en ?? "",
  };
}

export const isPageFormField = (field: string): field is PageFormField => Object.hasOwn(pageFormSchema.shape, field);

const orNull = (value: string) => (value.trim() === "" ? null : value.trim());

/** Form values to the PUT body (the whole page). Empty optional fields are sent as null. */
export function formToInput(form: PageForm): PageInput {
  return {
    title_ar: form.title_ar.trim(),
    title_en: orNull(form.title_en),
    content_ar: form.content_ar,
    content_en: form.content_en === "" ? null : form.content_en,
    seo_title_ar: orNull(form.seo_title_ar),
    seo_title_en: orNull(form.seo_title_en),
    seo_desc_ar: orNull(form.seo_desc_ar),
    seo_desc_en: orNull(form.seo_desc_en),
  };
}

export const pagesHref = "/admin/content/pages";
export const pageHref = (key: PageKey) => `${pagesHref}/${key}`;
