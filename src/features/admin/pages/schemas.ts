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
 * characters of HTML, SEO title 255 and description 500. The Arabic title is required, and the
 * Arabic content too (the form checks it, as the contact page may go without).
 * Messages are keys under Pages.form.error; the server checks again and its 422 shows under the field.
 */
export const pageFormSchema = z.object({
  title_ar: z.string().trim().min(1, "titleRequired").max(150, "tooLong"),
  title_en: z.string().trim().max(150, "tooLong"),
  // Required for every page but the contact one (its contact card is its content): checked on submit.
  content_ar: z.string().max(200_000, "contentTooLong"),
  content_en: z.string().max(200_000, "contentTooLong"),
  seo_title_ar: z.string().trim().max(255, "tooLong"),
  seo_title_en: z.string().trim().max(255, "tooLong"),
  seo_desc_ar: z.string().trim().max(500, "tooLong"),
  seo_desc_en: z.string().trim().max(500, "tooLong"),
  // REQ13 11, 13, 14: the page's own on / off, the about page's picture, the "last updated" line.
  is_visible: z.boolean(),
  image_path: z.string(),
  show_updated_at: z.boolean(),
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
    is_visible: page.is_visible ?? false,
    image_path: page.image_path ?? "",
    show_updated_at: page.show_updated_at ?? true,
  };
}

export const isPageFormField = (field: string): field is PageFormField => Object.hasOwn(pageFormSchema.shape, field);

const orNull = (value: string) => (value.trim() === "" ? null : value.trim());

/**
 * Form values to the PUT body (the whole page). Empty optional fields are sent as null. A picture is
 * only for the about page (the server refuses it elsewhere). The server may turn `is_visible` on by
 * itself on the first save with content: the form takes the value back from the response.
 */
export function formToInput(form: PageForm, key: PageKey): PageInput {
  return {
    is_visible: form.is_visible,
    show_updated_at: form.show_updated_at,
    ...(key === "about" ? { image_path: form.image_path || null } : {}),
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

/** No text in the HTML (the editor keeps "<p></p>" for an empty box). An empty page is not shown in the store footer. */
export const isEmptyHtml = (html: string | null | undefined) =>
  !html ||
  html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .trim() === "";

/** Words in the HTML's text, for the small counter under the editor. */
export const wordCount = (html: string) =>
  html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;

/** The page in the store: /{locale}/{key} (TD §8.1, app/[locale]/[page]). */
export const storePagePath = (key: PageKey, locale: "ar" | "en" = "ar") => `/${locale}/${key}`;

/** Pages that start from a ready template when their Arabic content is empty (owner's design). */
export const templatePages = ["warranty", "terms"] as const satisfies readonly PageKey[];
export type TemplatePage = (typeof templatePages)[number];
export const hasTemplate = (key: PageKey): key is TemplatePage => (templatePages as readonly string[]).includes(key);

/* ───────── The contact page's contact information (store settings, owner only, SRS §6.12) ───────── */

export type StoreSettings = Schemas["StoreSettings"];

/** The social links the API accepts (its settings rules), in the order of the form. */
export const socialNetworks = ["facebook", "instagram", "telegram", "tiktok", "youtube"] as const;
export type SocialNetwork = (typeof socialNetworks)[number];

const httpsOrEmpty = z
  .string()
  .trim()
  .max(255, "tooLong")
  .refine((value) => value === "" || /^https:\/\/\S+\.\S+/.test(value), "url");

/*
 * The contact card. Rules are the backend's store settings rules: WhatsApp 8 to 15 digits without +,
 * phone up to 30 (digits, spaces, dashes, a leading +), email, addresses up to 255, https links.
 * Messages are keys under Pages.form.contact.error.
 */
export const contactFormSchema = z
  .object({
    phone: z
      .string()
      .trim()
      .max(30, "tooLong")
      .refine((value) => value === "" || /^\+?[\d\s-]{6,}$/.test(value), "phone"),
    sameAsPhone: z.boolean(),
    whatsapp: z.string().trim(),
    email: z
      .string()
      .trim()
      .max(190, "tooLong")
      .refine((value) => value === "" || z.email().safeParse(value).success, "email"),
    address_ar: z.string().trim().max(255, "tooLong"),
    address_en: z.string().trim().max(255, "tooLong"),
    hours_ar: z.string().trim().max(255, "tooLong"),
    hours_en: z.string().trim().max(255, "tooLong"),
    // REQ13 15: a Google Maps link only (google.com/maps or maps.app.goo.gl); the server checks too.
    map_url: z
      .string()
      .trim()
      .max(500, "tooLong")
      .refine((value) => value === "" || /^https:\/\/((www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)\S*/i.test(value), "mapUrl"),
    social: z.object(Object.fromEntries(socialNetworks.map((network) => [network, httpsOrEmpty])) as Record<SocialNetwork, typeof httpsOrEmpty>),
  })
  .superRefine((value, context) => {
    if (value.sameAsPhone) {
      if (value.phone !== "" && !/^\d{8,15}$/.test(phoneDigits(value.phone))) {
        context.addIssue({ code: "custom", path: ["phone"], message: "whatsappFromPhone" });
      }
    } else if (value.whatsapp !== "" && !/^\d{8,15}$/.test(value.whatsapp)) {
      context.addIssue({ code: "custom", path: ["whatsapp"], message: "whatsapp" });
    }
  });
export type ContactForm = z.infer<typeof contactFormSchema>;

/** The phone as WhatsApp wants it: digits only, without + or spaces. */
export const phoneDigits = (phone: string) => phone.replace(/\D/g, "");

export function storeToContact(store: StoreSettings): ContactForm {
  const phone = store.phone ?? "";
  const whatsapp = store.whatsapp ?? "";
  return {
    phone,
    // "Same as the phone" is on for a new store, and when the saved numbers already match.
    sameAsPhone: whatsapp === "" ? phone === "" : whatsapp === phoneDigits(phone),
    whatsapp,
    email: store.email ?? "",
    address_ar: store.address_ar ?? "",
    address_en: store.address_en ?? "",
    hours_ar: store.hours_ar ?? "",
    hours_en: store.hours_en ?? "",
    map_url: store.map_url ?? "",
    social: Object.fromEntries(socialNetworks.map((network) => [network, store.social?.[network] ?? ""])) as Record<SocialNetwork, string>,
  };
}

/** The WhatsApp number the form will save. */
export const contactWhatsapp = (form: ContactForm) => (form.sameAsPhone ? phoneDigits(form.phone) : form.whatsapp.trim());

/**
 * The whole store group for PUT /admin/settings/store, which replaces every field: the name, logo and
 * map come back as the server has them, the contact fields from the form. Empty fields become null.
 */
export function contactToStore(form: ContactForm, store: StoreSettings): StoreSettings {
  const orNull = (value: string) => (value.trim() === "" ? null : value.trim());
  const social = Object.fromEntries(socialNetworks.flatMap((network) => (form.social[network] ? [[network, form.social[network].trim()]] : [])));
  return {
    name_ar: store.name_ar,
    name_en: store.name_en ?? null,
    logo_path: store.logo_path ?? null,
    map: store.map ?? null,
    phone: orNull(form.phone),
    whatsapp: orNull(contactWhatsapp(form)),
    email: orNull(form.email),
    address_ar: orNull(form.address_ar),
    address_en: orNull(form.address_en),
    hours_ar: orNull(form.hours_ar),
    hours_en: orNull(form.hours_en),
    map_url: orNull(form.map_url),
    social,
  };
}
