"use client";

import { useQuery } from "@tanstack/react-query";
import { clientGet } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import { orderKeys } from "./keys";

type SignedUrl = components["responses"]["SignedUrl"]["content"]["application/json"];

/** The server's signed links live 5 minutes: ask again a little before that. */
const SIGNED_URL_FRESH_MS = 4 * 60_000;

/**
 * Temporary signed link to a receipt image (GET /admin/orders/{id}/receipts/{receiptId}).
 * Asked only when the receipt is opened, through our BFF (the token stays in the httpOnly cookie).
 * The link itself carries its own signature, so the image loads from it without a token.
 */
export function useReceiptUrl(orderId: number, receiptId: number, enabled: boolean) {
  return useQuery({
    queryKey: orderKeys.receiptUrl(orderId, receiptId),
    queryFn: async () => {
      const response = await clientGet<SignedUrl>({ bff: "/api/admin", path: `/orders/${orderId}/receipts/${receiptId}` });
      return response.data;
    },
    enabled,
    staleTime: SIGNED_URL_FRESH_MS,
    gcTime: SIGNED_URL_FRESH_MS,
  });
}

