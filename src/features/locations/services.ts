import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { components } from "@/lib/api/schema";
import { apiGet } from "@/lib/api/server";
import type { ItemResponse, Locale } from "@/lib/api/types";

export type Governorate = components["schemas"]["Governorate"];

/**
 * All governorates (`for=signup` returns every one, SRS §1.3), public data without a token, so it
 * is cached. Used by forms and filters (the admin orders filter keeps disabled governorates too,
 * since older orders may point at one).
 */
export async function getAllGovernorates(locale: Locale): Promise<Governorate[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("governorates");
  const response = await apiGet<ItemResponse<Governorate[]>>({
    path: "/locations/governorates",
    locale,
    query: { for: "signup" },
  });
  return response.data;
}

/**
 * The governorates open for delivery (`for=delivery`), with their map centre: the checkout address.
 * Not cached: the backend sends no revalidation tag for governorates, and a governorate opened or
 * closed for delivery must show at once. The checkout page is per request anyway.
 */
export async function getDeliveryGovernorates(locale: Locale): Promise<Governorate[]> {
  const response = await apiGet<ItemResponse<Governorate[]>>({
    path: "/locations/governorates",
    locale,
    query: { for: "delivery" },
  });
  return response.data;
}
