import { z } from "zod";
import { announcementLimits as limits, isAnnouncementLink, isHexColor, type AnnouncementSettings } from "@/lib/announcement";
import { damascusDayOf, shiftDay } from "@/lib/format";

export const announcementHref = "/admin/content/announcement";

/*
 * The announcement bar's form (BACKEND_REQUESTS.md, item 2). Messages are keys under
 * Announcement.error; the server checks everything again and its 422 shows under the field.
 */
const plainText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, "tooLong")
    .refine((value) => !/<[^>]*>/.test(value), "html");
const color = z.string().trim().refine(isHexColor, "color");
const amount = ({ min, max }: { min: number; max: number }) => z.number().int().min(min).max(max);

const messageSchema = z.object({
  /** Only for the form's list (dragging, removing): the server knows a message by its place. */
  id: z.number(),
  text_ar: plainText(limits.text).refine((value) => value !== "", "required"),
  text_en: plainText(limits.text),
  link: z
    .string()
    .trim()
    .max(limits.link, "tooLong")
    .refine((value) => value === "" || isAnnouncementLink(value), "link"),
});

export const announcementFormSchema = z
  .object({
    is_active: z.boolean(),
    messages: z.array(messageSchema).max(limits.messages),
    badge_visible: z.boolean(),
    badge_ar: plainText(limits.badge),
    badge_en: plainText(limits.badge),
    background_color: color,
    text_color: color,
    speed: amount(limits.speed),
    gap: amount(limits.gap),
    direction: z.enum(["to_right", "to_left"]),
    pause_on_hover: z.boolean(),
    closable: z.boolean(),
    // Whole Damascus days ("Y-m-d", empty = no limit), like the home banners.
    starts_at: z.string(),
    ends_at: z.string(),
  })
  .superRefine((value, context) => {
    if (value.badge_visible && value.badge_ar === "") context.addIssue({ code: "custom", path: ["badge_ar"], message: "required" });
    if (value.starts_at && value.ends_at && value.ends_at < value.starts_at) {
      context.addIssue({ code: "custom", path: ["ends_at"], message: "endsBeforeStart" });
    }
  });

export type AnnouncementForm = z.infer<typeof announcementFormSchema>;
export type AnnouncementMessageForm = AnnouncementForm["messages"][number];

export function settingsToForm(settings: AnnouncementSettings): AnnouncementForm {
  return {
    is_active: settings.is_active,
    messages: settings.messages.map((message, index) => ({
      id: index + 1,
      text_ar: message.text_ar,
      text_en: message.text_en ?? "",
      link: message.link ?? "",
    })),
    badge_visible: settings.badge_visible,
    badge_ar: settings.badge_ar ?? "",
    badge_en: settings.badge_en ?? "",
    background_color: settings.background_color,
    text_color: settings.text_color,
    speed: settings.speed,
    gap: settings.gap,
    direction: settings.direction,
    pause_on_hover: settings.pause_on_hover,
    closable: settings.closable,
    starts_at: settings.starts_at ? damascusDayOf(settings.starts_at) : "",
    // Saved as the next midnight: the last day shown is the day before it.
    ends_at: settings.ends_at ? damascusDayOf(new Date(Date.parse(settings.ends_at) - 1000)) : "",
  };
}

const orNull = (value: string) => value.trim() || null;

/** The whole group (PUT replaces it). The days are sent without a zone: the server reads Damascus time. */
export function formToSettings(form: AnnouncementForm): AnnouncementSettings {
  return {
    ...form,
    messages: form.messages.map((message) => ({ text_ar: message.text_ar.trim(), text_en: orNull(message.text_en), link: orNull(message.link) })),
    badge_ar: orNull(form.badge_ar),
    badge_en: orNull(form.badge_en),
    starts_at: form.starts_at ? `${form.starts_at}T00:00:00` : null,
    ends_at: form.ends_at ? `${shiftDay(form.ends_at, 1)}T00:00:00` : null,
  };
}

/** What the saved bar does in the store right now. The store itself follows the server's clock. */
export function announcementState(settings: AnnouncementSettings, now: Date): "off" | "empty" | "scheduled" | "ended" | "live" {
  if (!settings.is_active) return "off";
  if (settings.messages.length === 0) return "empty";
  if (settings.starts_at && new Date(settings.starts_at) > now) return "scheduled";
  if (settings.ends_at && new Date(settings.ends_at) <= now) return "ended";
  return "live";
}

/** A server field name ("messages.0.text_ar", "speed") the form has, so a 422 lands under it. */
export function isAnnouncementField(form: AnnouncementForm, field: string): boolean {
  const message = /^messages\.(\d+)\.(text_ar|text_en|link)$/.exec(field);
  return message ? Number(message[1]) < form.messages.length : field !== "messages" && Object.hasOwn(form, field);
}
