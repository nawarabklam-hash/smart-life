import "server-only";
import { apiGet } from "@/lib/api/server";
import type { Address, ItemResponse, Locale, PaymentInfo } from "@/lib/api/types";

/*
 * Checkout data read on the server (contract Account and Checkout tags). Both send the customer's
 * token, so they are per request and never cached (CLAUDE.md: a token is never inside "use cache").
 */

/** GET /me/addresses: the saved addresses, the default one among them. */
export async function getMyAddresses(locale: Locale, token: string): Promise<Address[]> {
  const response = await apiGet<ItemResponse<Address[]>>({ path: "/me/addresses", locale, token });
  return response.data;
}

/** GET /checkout/payment-info: the enabled payment methods and the Sham Cash account (null when it is off). */
export async function getPaymentInfo(locale: Locale, token: string): Promise<PaymentInfo> {
  const response = await apiGet<ItemResponse<PaymentInfo>>({ path: "/checkout/payment-info", locale, token });
  return response.data;
}
