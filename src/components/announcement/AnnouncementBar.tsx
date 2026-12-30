import { getTranslations } from "next-intl/server";
import { getPublicSettings } from "@/features/settings/services";
import type { AppLocale } from "@/i18n/routing";
import { announcementTarget, isHexColor, type PublicAnnouncement } from "@/lib/announcement";
import { env } from "@/lib/env";
import { AnnouncementView } from "./AnnouncementView";
import { ClosableAnnouncement } from "./ClosableAnnouncement";

/**
 * The announcement bar above the store's header (owner, 2026-12-30), managed in the panel
 * (/admin/content/announcement). It scrolls away with the page. Nothing at all, not even its space,
 * when the server sends no bar: turned off, outside its dates, or no message in this language.
 */
export async function AnnouncementBar({ locale }: { locale: AppLocale }) {
  const [t, settings] = await Promise.all([getTranslations("Shell.announcement"), getPublicSettings(locale)]);
  // Until the contract has the field (lib/announcement.ts), it is read as optional.
  const bar = (settings as { announcement?: PublicAnnouncement | null }).announcement;
  if (!bar || bar.messages.length === 0 || !isHexColor(bar.background_color) || !isHexColor(bar.text_color)) return null;

  const view = {
    messages: bar.messages.map(({ text, link }) => ({ text, target: announcementTarget(link, locale, env.NEXT_PUBLIC_SITE_URL) })),
    badge: bar.badge,
    background: bar.background_color,
    color: bar.text_color,
    speed: bar.speed,
    gap: bar.gap,
    direction: bar.direction,
    pauseOnHover: bar.pause_on_hover,
    locale,
    label: t("label"),
  };
  return bar.closable ? <ClosableAnnouncement {...view} version={bar.version} closeLabel={t("close")} /> : <AnnouncementView {...view} />;
}
