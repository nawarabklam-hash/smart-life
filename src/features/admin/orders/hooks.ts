"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { clientFetch, clientGet } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import type { ItemResponse } from "@/lib/api/types";
import { orderKeys } from "./keys";
import type { AdminOrderDetail, AdvanceTarget, CancelInput, NoteInput, OrderNote } from "./schemas";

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


/** One staff decision on an order (SRS §5.5): each maps to its own endpoint in the contract. */
export type OrderAction =
  | { type: "confirm" }
  | { type: "reject_receipt"; reason: string }
  | { type: "advance"; to: AdvanceTarget; confirm: boolean }
  | { type: "revert"; reason: string }
  | ({ type: "cancel" } & CancelInput);

function actionRequest(action: OrderAction): { path: string; body?: unknown } {
  switch (action.type) {
    case "confirm":
      return { path: "/confirm" };
    case "reject_receipt":
      return { path: "/reject-receipt", body: { reason: action.reason } };
    case "advance":
      // confirm=true is required when the jump skips a step (AUDIT1), else 409 CONFIRMATION_REQUIRED.
      return { path: "/advance", body: action.confirm ? { to: action.to, confirm: true } : { to: action.to } };
    case "revert":
      return { path: "/revert", body: { reason: action.reason } };
    case "cancel":
      return { path: "/cancel", body: { reason: action.reason, fraud: action.fraud, block: action.block } };
  }
}

/**
 * Confirm, reject the receipt, advance, revert or cancel (POST /admin/orders/{id}/...). The page itself is
 * a Server Component, so the caller refreshes it after success; nothing is cached on the client.
 * A 409 STATE_CONFLICT means someone else changed the order first: its message says who (SRS §5.5).
 */
export function useOrderAction(orderId: number) {
  return useMutation({
    mutationFn: async (action: OrderAction) => {
      const { path, body } = actionRequest(action);
      const response = await clientFetch<ItemResponse<AdminOrderDetail>>({
        bff: "/api/admin",
        path: `/orders/${orderId}${path}`,
        method: "POST",
        body,
      });
      return response.data;
    },
  });
}

/**
 * POST /admin/customers/{id}/block for the order's account (SRS §4.4), from a cancelled order's card.
 * The reason is required and only the admins see it.
 */
export function useBlockOrderCustomer(userId: number) {
  return useMutation({
    mutationFn: (reason: string) =>
      clientFetch<unknown>({ bff: "/api/admin", path: `/customers/${userId}/block`, method: "POST", body: { reason } }),
  });
}

/** POST /admin/orders/{id}/unmark-fraud (REQ9, owner): no body; the order comes back with is_fraud false. */
export function useUnmarkFraud(orderId: number) {
  return useMutation({
    mutationFn: () => clientFetch<ItemResponse<AdminOrderDetail>>({ bff: "/api/admin", path: `/orders/${orderId}/unmark-fraud`, method: "POST" }),
  });
}

/** POST /admin/orders/{id}/notes: a staff-only note (SRS §6.4). */
export function useAddOrderNote(orderId: number) {
  return useMutation({
    mutationFn: async (input: NoteInput) => {
      const response = await clientFetch<ItemResponse<OrderNote>>({
        bff: "/api/admin",
        path: `/orders/${orderId}/notes`,
        method: "POST",
        body: input,
      });
      return response.data;
    },
  });
}
