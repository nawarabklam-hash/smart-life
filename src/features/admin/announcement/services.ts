import "server-only";
import { requireAbilityWith } from "@/features/admin/auth/session";
import type { AnnouncementSettings } from "@/lib/announcement";
import { apiGet } from "@/lib/api/server";
import type { ItemResponse } from "@/lib/api/types";
import { adminLocale } from "../i18n";

/**
 * GET /admin/settings/announcement, the owner's only (settings.manage), checked on the server before
 * anything shows. Per request with the owner's token, never "use cache".
 */
export async function loadAnnouncement(): Promise<AnnouncementSettings> {
  const { data } = await requireAbilityWith("settings.manage", (token) =>
    apiGet<ItemResponse<AnnouncementSettings>>({ path: "/admin/settings/announcement", locale: adminLocale, token }),
  );
  return (await data).data;
}
