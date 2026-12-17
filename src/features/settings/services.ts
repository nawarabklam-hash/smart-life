import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { components } from "@/lib/api/schema";
import { apiGet } from "@/lib/api/server";
import type { ItemResponse, Locale } from "@/lib/api/types";

export type PublicSettings = components["schemas"]["PublicSettings"];

/**
 * GET /settings/public: the store's public details (name, phone, WhatsApp...), without a token, so it is
 * cached like the catalog (10 minutes, TD §8.2) under the `settings` tag the backend revalidates.
 * Also tagged `exchange-rate`: `currency` changes with the rate (contract x-revalidate, FX1).
 */
export async function getPublicSettings(locale: Locale): Promise<PublicSettings> {
  "use cache";
  cacheLife({ revalidate: 600 });
  cacheTag("settings", "exchange-rate");
  const response = await apiGet<ItemResponse<PublicSettings>>({ path: "/settings/public", locale });
  return response.data;
}
