import { z } from "zod";
import type { components } from "@/lib/api/schema";
import { damascusDayOf, shiftDay } from "@/lib/format";

type Schemas = components["schemas"];
export type AdminBanner = Schemas["AdminBanner"];
export type BannerInput = Schemas["AdminBannerInput"];
export type BannerLinkType = NonNullable<BannerInput["link_type"]>;

/** The link types, in the order of the form's menu (SRS §6.11). */
export const linkTypes = ["none", "product", "category", "brand", "url"] as const satisfies readonly BannerLinkType[];
export type TargetLinkType = Exclude<BannerLinkType, "none" | "url">;

/** The four image slots: desktop and phone, Arabic (required) and English (optional, SRS §6.11). */
export const imageFields = ["image_desktop_ar", "image_mobile_ar", "image_desktop_en", "image_mobile_en"] as const;
export type ImageFieldName = (typeof imageFields)[number];
export const imageKey = {
  image_desktop_ar: "desktop_ar",
  image_mobile_ar: "mobile_ar",
  image_desktop_en: "desktop_en",
  image_mobile_en: "mobile_en",
} as const satisfies Record<ImageFieldName, keyof NonNullable<AdminBanner["images"]>>;

/*
 * The banner form. Rules are the backend's BannerRequest: Arabic images required, a target for a
 * product / category / brand link, an https URL up to 255 for a free link. Messages are keys under
 * Banners.form.error; the server checks everything again and its 422 shows under the field.
 */
export const bannerFormSchema = z
  .object({
    image_desktop_ar: z.string().min(1, "imageRequired"),
    image_mobile_ar: z.string().min(1, "imageRequired"),
    image_desktop_en: z.string(),
    image_mobile_en: z.string(),
    link_type: z.enum(linkTypes),
    link_target: z.string().trim(),
    is_active: z.boolean(),
    // REQ13 9, 10: text for the picture, and the days it shows (Damascus days "Y-m-d", empty = no limit).
    alt_ar: z.string().trim().max(255, "tooLong"),
    alt_en: z.string().trim().max(255, "tooLong"),
    starts_at: z.string(),
    ends_at: z.string(),
  })
  .superRefine((value, context) => {
    if (value.starts_at && value.ends_at && value.ends_at < value.starts_at) {
      context.addIssue({ code: "custom", path: ["ends_at"], message: "endsBeforeStart" });
    }
    if (value.link_type === "none") return;
    if (value.link_target === "") {
      context.addIssue({ code: "custom", path: ["link_target"], message: `targetRequired.${value.link_type}` });
      return;
    }
    if (value.link_type === "url") {
      if (value.link_target.length > 255) context.addIssue({ code: "custom", path: ["link_target"], message: "tooLong" });
      else if (!/^https:\/\/[^\s/$.?#].[^\s]*$/i.test(value.link_target)) {
        context.addIssue({ code: "custom", path: ["link_target"], message: "urlInvalid" });
      }
    }
  });

export type BannerForm = z.infer<typeof bannerFormSchema>;
export type BannerFormField = keyof BannerForm;

export const emptyBannerForm: BannerForm = {
  image_desktop_ar: "",
  image_mobile_ar: "",
  image_desktop_en: "",
  image_mobile_en: "",
  link_type: "none",
  link_target: "",
  is_active: true,
  alt_ar: "",
  alt_en: "",
  starts_at: "",
  ends_at: "",
};

export function bannerToForm(banner: AdminBanner): BannerForm {
  return {
    image_desktop_ar: banner.image_desktop_ar ?? "",
    image_mobile_ar: banner.image_mobile_ar ?? "",
    image_desktop_en: banner.image_desktop_en ?? "",
    image_mobile_en: banner.image_mobile_en ?? "",
    link_type: banner.link_type ?? "none",
    link_target: banner.link_target ?? "",
    is_active: banner.is_active ?? true,
    alt_ar: banner.alt_ar ?? "",
    alt_en: banner.alt_en ?? "",
    starts_at: banner.starts_at ? damascusDayOf(banner.starts_at) : "",
    // Saved as the next midnight: the last day shown is the day before it.
    ends_at: banner.ends_at ? damascusDayOf(new Date(Date.parse(banner.ends_at) - 1000)) : "",
  };
}

/**
 * "Scheduled" before its start, "ended" after its end (REQ13 10), from the saved dates and `now`;
 * null when it is in its window. The store follows the server's own clock.
 */
export function bannerTiming(banner: AdminBanner, now: Date): "scheduled" | "ended" | null {
  if (banner.starts_at && new Date(banner.starts_at) > now) return "scheduled";
  if (banner.ends_at && new Date(banner.ends_at) <= now) return "ended";
  return null;
}

/** Form field and API field have the same names: a 422 lands under the field it names. */
export const isBannerFormField = (field: string): field is BannerFormField => Object.hasOwn(emptyBannerForm, field);

/**
 * Form values to the request body, limited to `fields` (the changed ones on edit). The link type and
 * target always travel together, so the server checks the target against the right type. Empty
 * English images are sent as null (the Arabic ones are used, SRS §6.11).
 */
export function formToInput(form: BannerForm, fields: Iterable<BannerFormField>): BannerInput {
  const wanted = new Set(fields);
  if (wanted.has("link_type") || wanted.has("link_target")) {
    wanted.add("link_type");
    wanted.add("link_target");
  }
  const all: Required<BannerInput> = {
    image_desktop_ar: form.image_desktop_ar,
    image_mobile_ar: form.image_mobile_ar,
    image_desktop_en: form.image_desktop_en || null,
    image_mobile_en: form.image_mobile_en || null,
    link_type: form.link_type,
    link_target: form.link_type === "none" ? null : form.link_target.trim(),
    is_active: form.is_active,
    alt_ar: form.alt_ar.trim() || null,
    alt_en: form.alt_en.trim() || null,
    // Whole Damascus days (owner: the hour does not matter): from the first day's midnight to the
    // midnight after the last day. Sent without a zone: the server reads it as Damascus time (contract).
    starts_at: form.starts_at ? `${form.starts_at}T00:00:00` : null,
    ends_at: form.ends_at ? `${shiftDay(form.ends_at, 1)}T00:00:00` : null,
  };
  const body: Record<string, unknown> = {};
  for (const field of wanted) body[field] = all[field];
  return body as BannerInput;
}

/** A category or brand for the link menus: its id and Arabic name, children one level deep. */
export type TargetRef = { id: number; name_ar: string; children?: TargetRef[] };
export type LinkRefs = { categories: TargetRef[]; brands: TargetRef[] };

export const bannersHref = "/admin/content/banners";
export const bannerHref = (id: number) => `${bannersHref}/${id}`;
