import "server-only";
import { apiGet } from "@/lib/api/server";
import type { ItemResponse } from "@/lib/api/types";
import { adminLocale } from "../i18n";
import type { ExchangeRateSettings, PaymentSettings, ShamcashSettings, StoreSettings } from "./schemas";

/* Settings (SRS §6.12, FX1): per request with the owner's token, never "use cache". */

async function getSetting<T>(token: string, group: "store" | "payments" | "shamcash" | "exchange-rate"): Promise<T> {
  const response = await apiGet<ItemResponse<T>>({ path: `/admin/settings/${group}`, locale: adminLocale, token });
  return response.data;
}

/** All four groups at once, for the settings page. */
export async function getSettings(token: string) {
  const [store, payments, shamcash, exchange] = await Promise.all([
    getSetting<StoreSettings>(token, "store"),
    getSetting<PaymentSettings>(token, "payments"),
    getSetting<ShamcashSettings>(token, "shamcash"),
    getSetting<ExchangeRateSettings>(token, "exchange-rate"),
  ]);
  return { store, payments, shamcash, exchange };
}
