"use client";

import { useMutation } from "@tanstack/react-query";
import { clientFetch } from "@/lib/api/client";
import type { ItemResponse } from "@/lib/api/types";
import { saveStoreSettings } from "../store-settings";
import type { ExchangeRateSettings, PaymentSettings, ShamcashSettings, StoreSettings } from "./schemas";

/*
 * Settings writes (SRS §6.12, FX1) through the admin BFF. Each group is saved whole with PUT; the
 * page refreshes from the server after a success.
 */

function useSaveSetting<T>(group: "payments" | "shamcash" | "exchange-rate") {
  return useMutation({
    mutationFn: async (input: T) => {
      const response = await clientFetch<ItemResponse<T>>({ bff: "/api/admin", path: `/settings/${group}`, method: "PUT", body: input });
      return response.data;
    },
  });
}

/** The names and the logo; the rest of the store group stays as it is on the server. */
export const useSaveStore = () => useMutation({ mutationFn: (changes: Partial<StoreSettings>) => saveStoreSettings(changes) });
export const useSavePayments = () => useSaveSetting<PaymentSettings>("payments");
export const useSaveShamcash = () => useSaveSetting<ShamcashSettings>("shamcash");
export const useSaveExchangeRate = () => useSaveSetting<ExchangeRateSettings>("exchange-rate");

/**
 * POST /admin/settings/exchange-rate/refresh: reads SP Today now. 502 when it cannot be read, 409
 * EXCHANGE_RATE_REJECTED for a jump (send again with confirm) or a reading outside the bounds; the rate stays.
 */
export function useRefreshExchangeRate() {
  return useMutation({
    mutationFn: async (confirm: boolean = false) => {
      const response = await clientFetch<ItemResponse<ExchangeRateSettings>>({
        bff: "/api/admin",
        path: "/settings/exchange-rate/refresh",
        method: "POST",
        body: { confirm },
      });
      return response.data;
    },
  });
}
