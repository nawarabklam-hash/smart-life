"use client";

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import { clientFetch, clientGet } from "@/lib/api/client";
import type { ItemResponse, ListResponse, Order, OrderSummary } from "@/lib/api/types";
import { orderKeys } from "./keys";
import { ORDERS_PER_PAGE } from "./status";

type Locale = "ar" | "en";

const orderPath = (number: string) => `/orders/${encodeURIComponent(number)}`;

/**
 * Does the signed-in user have any order? GET /orders with one per page, read once and kept: placing
 * an order refreshes it (checkout), and an order never disappears. Any failure (a stale session):
 * no, quietly. Only rendered for someone with a session cookie.
 */
export function useHasOrders() {
  return useQuery({
    queryKey: orderKeys.exists,
    queryFn: () =>
      clientGet<ListResponse<OrderSummary>>({ bff: "/api/proxy", path: "/orders", query: { page: 1, per_page: 1 } }).then(
        (response) => response.meta.total > 0,
      ),
    staleTime: Infinity,
    retry: false,
  });
}

/** GET /orders, newest first (contract), 12 at a time with "Show more". */
export function useMyOrders() {
  const locale = useLocale() as Locale;
  return useInfiniteQuery({
    queryKey: orderKeys.list(locale),
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      clientGet<ListResponse<OrderSummary>>({ bff: "/api/proxy", path: "/orders", query: { page: pageParam, per_page: ORDERS_PER_PAGE }, locale }),
    getNextPageParam: (last) => (last.meta.page * last.meta.per_page < last.meta.total ? last.meta.page + 1 : undefined),
  });
}

/**
 * One order, starting from the server's copy (the page renders with it), then read again through
 * the BFF when the customer comes back to the tab, so a status the shop changed meanwhile shows.
 */
export function useOrder(initial: Order) {
  const locale = useLocale() as Locale;
  return useQuery({
    queryKey: orderKeys.detail(locale, initial.number),
    queryFn: () => clientGet<ItemResponse<Order>>({ bff: "/api/proxy", path: orderPath(initial.number), locale }).then((r) => r.data),
    initialData: initial,
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  });
}

/** After a change the server sends the whole order back: it takes the page's place, and the list is read again. */
function useOrderChange<T>(number: string, send: (body: T, locale: Locale) => Promise<Order>) {
  const locale = useLocale() as Locale;
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: T) => send(body, locale),
    onSuccess: (order) => {
      queryClient.setQueryData(orderKeys.detail(locale, number), order);
      void queryClient.invalidateQueries({ queryKey: orderKeys.list(locale) });
    },
  });
}

/** POST /orders/{number}/cancel with the customer's reason. */
export function useCancelOrder(number: string) {
  return useOrderChange<string>(number, (reason, locale) =>
    clientFetch<ItemResponse<Order>>({ bff: "/api/proxy", path: `${orderPath(number)}/cancel`, method: "POST", body: { reason }, locale }).then(
      (r) => r.data,
    ),
  );
}

/** POST /orders/{number}/receipts: a new receipt after a rejected one (multipart). */
export function useUploadReceipt(number: string) {
  return useOrderChange<File>(number, (file, locale) => {
    const body = new FormData();
    body.append("receipt", file);
    return clientFetch<ItemResponse<Order>>({ bff: "/api/proxy", path: `${orderPath(number)}/receipts`, method: "POST", body, locale }).then(
      (r) => r.data,
    );
  });
}

/**
 * GET /orders/{number}/receipts/{id}: a signed link to the receipt photo, valid 5 minutes
 * (contract). Asked again after 4 minutes so the thumbnail never points at an expired link.
 */
export function useReceiptUrl(number: string, id: number | null) {
  return useQuery({
    queryKey: orderKeys.receipt(number, id ?? 0),
    enabled: id !== null,
    staleTime: 4 * 60_000,
    refetchInterval: 4 * 60_000,
    queryFn: () =>
      clientGet<ItemResponse<{ url: string; expires_at: string }>>({ bff: "/api/proxy", path: `${orderPath(number)}/receipts/${id}` }).then(
        (r) => r.data.url,
      ),
  });
}
