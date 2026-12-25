import { clientFetch, clientGet } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import type { ItemResponse } from "@/lib/api/types";

type StoreSettings = components["schemas"]["StoreSettings"];

/**
 * Saves some fields of the store's settings. PUT /admin/settings/store replaces the whole group, and
 * two screens edit parts of it (settings: names and logo; the contact page: the rest). So the group is
 * read again right before saving: a page opened earlier never puts back the other screen's old values.
 */
export async function saveStoreSettings(changes: Partial<StoreSettings>): Promise<StoreSettings> {
  const { data: current } = await clientGet<ItemResponse<StoreSettings>>({ bff: "/api/admin", path: "/settings/store" });
  const { data: saved } = await clientFetch<ItemResponse<StoreSettings>>({
    bff: "/api/admin",
    path: "/settings/store",
    method: "PUT",
    body: { ...current, ...changes, logo_url: undefined }, // logo_url is read only
  });
  return saved;
}
