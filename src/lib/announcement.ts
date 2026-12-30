import type { Locale } from "@/lib/api/types";

/*
 * The announcement bar (owner, 2026-12-30): what the store and the panel share.
 *
 * TEMPORARY TYPES. The contract does not have the bar yet: these copy BACKEND_REQUESTS.md, item 2.
 * When openapi.yaml has it, run `npm run gen:api` and replace the two types below with
 * components["schemas"]["AnnouncementSettings"] and ["PublicAnnouncement"].
 */
export type AnnouncementDirection = "to_right" | "to_left";

/** GET / PUT /admin/settings/announcement. */
export type AnnouncementSettings = {
  is_active: boolean;
  messages: { text_ar: string; text_en: string | null; link: string | null }[];
  badge_visible: boolean;
  badge_ar: string | null;
  badge_en: string | null;
  background_color: string;
  text_color: string;
  speed: number;
  gap: number;
  direction: AnnouncementDirection;
  pause_on_hover: boolean;
  closable: boolean;
  starts_at: string | null;
  ends_at: string | null;
};

/** `announcement` in GET /settings/public: null when there is nothing to show. */
export type PublicAnnouncement = {
  version: string;
  messages: { text: string; link: string | null }[];
  badge: string | null;
  background_color: string;
  text_color: string;
  speed: number;
  gap: number;
  direction: AnnouncementDirection;
  pause_on_hover: boolean;
  closable: boolean;
};

/** The server's limits (the panel's form). */
export const announcementLimits = {
  messages: 10,
  text: 200,
  badge: 30,
  link: 500,
  speed: { min: 10, max: 100 },
  gap: { min: 20, max: 300 },
} as const;

export const isHexColor = (value: string) => /^#[0-9a-f]{6}$/i.test(value);

/**
 * A message's link: a path inside the store ("/c/mobiles") or an http(s) address. Spaces, line breaks
 * and backslashes are refused: a browser reads "/\t/evil.com" and "/\evil.com" as another site.
 */
export function isAnnouncementLink(value: string): boolean {
  if (/[\s\\]/.test(value)) return false;
  if (value.startsWith("/")) return !value.startsWith("//");
  if (!/^https?:\/\//i.test(value)) return false;
  return URL.canParse(value);
}

/**
 * Where a message goes, or null for no link or one we do not accept (checked again here although the
 * server did). A path or an address of this very site stays in the visitor's language.
 */
export function announcementTarget(link: string | null, locale: Locale, siteUrl: string): { href: string; external: boolean } | null {
  if (!link || !isAnnouncementLink(link)) return null;
  let path = link;
  if (!link.startsWith("/")) {
    const url = new URL(link);
    if (url.origin !== new URL(siteUrl).origin) return { href: url.href, external: true };
    path = `${url.pathname}${url.search}${url.hash}`;
  }
  const rest = path.replace(/^\/(?:ar|en)(?=[/?#]|$)/, "");
  return { href: `/${locale}${rest === "/" ? "" : rest}`, external: false };
}

/** WCAG contrast between two "#RRGGBB" colours, 1 to 21. Text needs 4.5. */
export function contrastRatio(a: string, b: string): number {
  const luminance = (hex: string) => {
    const [r = 0, g = 0, blue = 0] = [1, 3, 5].map((start) => {
      const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
      return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * blue;
  };
  const [light = 0, dark = 0] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}
