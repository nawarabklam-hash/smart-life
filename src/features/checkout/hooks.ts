"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import { cartKeys } from "@/features/cart/keys";
import { orderKeys } from "@/features/orders/keys";
import { clientFetch } from "@/lib/api/client";
import { isApiError } from "@/lib/api/errors";
import type { Order, Quote, QuoteRequest } from "@/lib/api/types";
import { checkoutKeys } from "./keys";

type Locale = "ar" | "en";

export type QuoteResult = {
  quote: Quote;
  /** The server refused the coupon (COUPON_INVALID): its message, and `quote` is priced without it. */
  couponError?: string;
};

function postQuote(locale: Locale, body: QuoteRequest) {
  return clientFetch<{ data: Quote }>({ bff: "/api/proxy", path: "/checkout/quote", method: "POST", body, locale }).then(
    (response) => response.data,
  );
}

/**
 * The order summary (POST /checkout/quote), asked again whenever the governorate, the payment method
 * or the coupon changes (contract: nothing is stored on the server). `input` is null until both a
 * governorate and a payment method are known. A refused coupon is asked again without it, so the
 * summary still shows (owner's checkout spec), and its message goes under the coupon field.
 * Other errors (an item gone, a closed governorate...) come back as the query's error.
 */
export function useQuote(input: QuoteRequest | null) {
  const locale = useLocale() as Locale;
  return useQuery({
    queryKey: checkoutKeys.quote(locale, input),
    enabled: input !== null,
    // The old summary stays on screen (faded) only while the same governorate is re-priced (a coupon,
    // a payment method). Another address clears it at once: its fee would be the wrong one (owner).
    placeholderData: (previous, previousQuery) =>
      input && previousQuery?.queryKey[3]?.governorate_id === input.governorate_id ? previous : undefined,
    // Always asked again when the page is opened: the cart may have changed since.
    staleTime: 0,
    retry: false,
    queryFn: async (): Promise<QuoteResult> => {
      const body = input as QuoteRequest;
      try {
        return { quote: await postQuote(locale, body) };
      } catch (error) {
        if (!body.coupon_code || !isApiError(error) || error.code !== "COUPON_INVALID") throw error;
        return { quote: await postQuote(locale, { ...body, coupon_code: null }), couponError: error.message };
      }
    },
  });
}

/**
 * POST /orders (multipart, through the store BFF). On success the account cart is read again from
 * the server (it decides what is left in it), so the header badge follows.
 */
export function usePlaceOrder() {
  const locale = useLocale() as Locale;
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: FormData) =>
      clientFetch<{ data: Order }>({ bff: "/api/proxy", path: "/orders", method: "POST", body, locale }).then((response) => response.data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: cartKeys.all });
      // The header's "My orders" button shows from the first order on.
      void queryClient.invalidateQueries({ queryKey: orderKeys.all });
    },
  });
}
