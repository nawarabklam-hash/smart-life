"use client";

import { keepPreviousData, useIsMutating, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { toast } from "@/components/ui/Toast";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useRouter } from "@/i18n/navigation";
import { clientFetch } from "@/lib/api/client";
import { isApiError } from "@/lib/api/errors";
import type { Cart, CartItemInput, CartLine } from "@/lib/api/types";
import { links } from "@/lib/links";
import { cartSession, type CartMode } from "./cart-session";
import { cartKeys } from "./keys";
import { localCart } from "./local-cart";

type Locale = "ar" | "en";
type CartResponse = { data: Cart };

/** Owner's cart spec: a guest's cart is re-priced 400 ms after the last change (preview: 60 calls a minute). */
const PREVIEW_DEBOUNCE_MS = 400;
/** A signed-in customer's quantity is saved 400 ms after the last tap, not once per tap. */
const QTY_DEBOUNCE_MS = 400;
/** Account cart changes go one after another: each answer is the whole cart, so a late one must not replace a newer. */
const CART_QUEUE = { id: "cart" };

export function useCartMode(): CartMode {
  return useSyncExternalStore(cartSession.subscribe, cartSession.getSnapshot, cartSession.getServerSnapshot);
}

function useLocalItems(): CartItemInput[] {
  return useSyncExternalStore(localCart.subscribe, localCart.getSnapshot, localCart.getServerSnapshot);
}

function cartCall(locale: Locale, path: string, method: "GET" | "POST" | "PATCH" | "DELETE" = "GET", body?: unknown) {
  return clientFetch<CartResponse>({ bff: "/api/proxy", path, method, body, locale }).then((response) => response.data);
}

/** A 401 on the account cart: the token expired or was revoked. This tab goes on as a guest. */
function onUnauthenticated(error: unknown) {
  if (isApiError(error) && error.status === 401) cartSession.set("guest");
}

function useAccountCart(enabled: boolean) {
  const locale = useLocale() as Locale;
  return useQuery({
    queryKey: cartKeys.account(locale),
    enabled,
    staleTime: 30_000,
    queryFn: async () => {
      try {
        return await cartCall(locale, "/cart");
      } catch (error) {
        onUnauthenticated(error);
        throw error;
      }
    },
  });
}

export type CartView = {
  mode: CartMode;
  /** null while loading, on error, or when a guest's cart is empty (`empty`). */
  cart: Cart | null;
  empty: boolean;
  loading: boolean;
  error: boolean;
  /** A change is waiting for the server's new prices: totals are about to change. */
  updating: boolean;
  retry: () => void;
};

/**
 * The cart as the server prices it (contract: GET /cart signed in, POST /cart/preview for a guest).
 * A guest's lines show their quantity from the browser at once; their prices follow the next preview.
 */
export function useCart(): CartView {
  const locale = useLocale() as Locale;
  const mode = useCartMode();
  const items = useLocalItems();
  const sent = useDebouncedValue(items, PREVIEW_DEBOUNCE_MS);
  const account = useAccountCart(mode === "user");

  const preview = useQuery({
    queryKey: cartKeys.preview(locale, sent),
    enabled: mode === "guest" && sent.length > 0,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    queryFn: async () => {
      const cart = await cartCall(locale, "/cart/preview", "POST", { items: sent });
      // The server drops variants that no longer exist: forget them here too, so the badge agrees.
      const returned = new Set(cart.lines.map((line) => line.variant_id));
      const gone = sent.filter((item) => !returned.has(item.variant_id)).map((item) => item.variant_id);
      if (gone.length > 0) localCart.remove(gone);
      return cart;
    },
  });

  if (mode === "user") {
    return {
      mode,
      cart: account.data ?? null,
      empty: account.data?.lines.length === 0,
      loading: account.isPending,
      error: account.isError && !account.data,
      updating: account.isFetching && !account.isPending,
      retry: () => void account.refetch(),
    };
  }
  if (mode === "guest") {
    if (items.length === 0) {
      return { mode, cart: null, empty: true, loading: false, error: false, updating: false, retry: () => {} };
    }
    const priced = preview.data ?? null;
    const quantities = new Map(items.map((item) => [item.variant_id, item.qty]));
    // Lines the customer removed disappear at once; quantities are the browser's own.
    const cart = priced
      ? {
          ...priced,
          lines: priced.lines
            .filter((line) => quantities.has(line.variant_id))
            .map((line) => ({ ...line, qty: quantities.get(line.variant_id) ?? line.qty })),
        }
      : null;
    return {
      mode,
      cart,
      empty: false,
      loading: !priced && !preview.isError,
      error: preview.isError && !priced,
      updating: items !== sent || preview.isFetching || preview.isPlaceholderData,
      retry: () => void preview.refetch(),
    };
  }
  return { mode, cart: null, empty: false, loading: true, error: false, updating: false, retry: () => {} };
}

/**
 * The number on the cart icon (header and bottom bar). Signed in: the server's `item_count`.
 * A guest: the pieces in the browser's cart, without asking the server on every page (preview's
 * limit is 60 calls a minute); the cart page shows the server's count.
 */
export function useCartCount(): number | null {
  const mode = useCartMode();
  const items = useLocalItems();
  const account = useAccountCart(mode === "user");
  if (mode === "user") return account.data?.item_count ?? null;
  if (mode === "guest") return items.reduce((sum, item) => sum + item.qty, 0);
  return null;
}

/** The server's message when it sent one (shown as is, CLAUDE.md Errors), else ours. */
function useErrorText() {
  const t = useTranslations("Cart");
  return (error: unknown): string => {
    if (isApiError(error)) {
      if (error.status === 429) return t("errors.throttled");
      const field = error.fieldErrors.variant_id?.[0] ?? error.fieldErrors.qty?.[0];
      if (field) return field;
      if (error.code && error.message) return error.message;
    }
    return t("errors.generic");
  };
}

/**
 * "Add to cart" (product page, a card's "+", the trader's "+X"). Signed in: POST /cart/items (it adds
 * to an existing line, capped at 999). A guest: the browser's cart. Then a short message with a link
 * to the cart. Resolves to true when it was added.
 */
export function useAddToCart() {
  const locale = useLocale() as Locale;
  const queryClient = useQueryClient();
  const router = useRouter();
  const t = useTranslations("Cart");
  const errorText = useErrorText();

  const mutation = useMutation({
    scope: CART_QUEUE,
    mutationFn: async ({ variantId, qty }: { variantId: number; qty: number }) => {
      let mode = await cartSession.whenKnown();
      if (mode === "user") {
        try {
          const cart = await cartCall(locale, "/cart/items", "POST", { variant_id: variantId, qty });
          queryClient.setQueryData(cartKeys.account(locale), cart);
          return;
        } catch (error) {
          onUnauthenticated(error);
          if (!(isApiError(error) && error.status === 401)) throw error;
          mode = "guest";
        }
      }
      if (localCart.add(variantId, qty) === "full") throw new CartFullError();
    },
  });

  const add = async (variantId: number, qty: number, { quiet = false }: { quiet?: boolean } = {}): Promise<boolean> => {
    try {
      await mutation.mutateAsync({ variantId, qty });
      if (!quiet) {
        toast.add({
          title: t("added"),
          actionProps: { children: t("viewCart"), onClick: () => router.push(links.cart()) },
        });
      }
      return true;
    } catch (error) {
      toast.add({ title: error instanceof CartFullError ? t("errors.full", { max: 50 }) : errorText(error), type: "error" });
      return false;
    }
  };

  return { add, pending: mutation.isPending };
}

class CartFullError extends Error {}

/**
 * Changing, removing and clearing lines on the cart page. Signed in: the server's endpoints, each
 * answering with the whole cart (it replaces ours). A guest: the browser's cart, re-priced after.
 */
export function useCartActions(mode: CartMode) {
  const locale = useLocale() as Locale;
  const queryClient = useQueryClient();
  const errorText = useErrorText();

  // Lines whose new quantity is on screen but not sent yet.
  const [unsaved, setUnsaved] = useState<ReadonlySet<number>>(new Set());
  const sending = useIsMutating({ mutationKey: cartKeys.change }) > 0;

  const accountCall = useMutation({
    mutationKey: cartKeys.change,
    scope: CART_QUEUE,
    mutationFn: ({ path, method, body }: { path: string; method: "PATCH" | "DELETE"; body?: unknown }) => cartCall(locale, path, method, body),
    onSuccess: (cart) => queryClient.setQueryData(cartKeys.account(locale), cart),
    onError: (error) => {
      onUnauthenticated(error);
      toast.add({ title: errorText(error), type: "error" });
      // The server kept its own state (e.g. not enough stock): show it again.
      void queryClient.invalidateQueries({ queryKey: cartKeys.account(locale) });
    },
  });

  return {
    setQty: (line: CartLine, qty: number) => {
      if (mode === "guest") localCart.setQty(line.variant_id, qty);
      else if (line.id != null) return accountCall.mutateAsync({ path: `/cart/items/${line.id}`, method: "PATCH", body: { qty } });
    },
    remove: (line: CartLine) => {
      if (mode === "guest") localCart.remove([line.variant_id]);
      else if (line.id != null) accountCall.mutate({ path: `/cart/items/${line.id}`, method: "DELETE" });
    },
    /** "Remove unavailable": the lines that are `unavailable` or `removed` (not `not_enough_stock`). */
    removeUnavailable: (cart: Cart) => {
      if (mode === "guest") {
        localCart.remove(cart.lines.filter((line) => line.status === "unavailable" || line.status === "removed").map((line) => line.variant_id));
      } else accountCall.mutate({ path: "/cart/unavailable", method: "DELETE" });
    },
    markUnsaved: (variantId: number, waiting: boolean) =>
      setUnsaved((lines) => {
        if (lines.has(variantId) === waiting) return lines;
        const next = new Set(lines);
        if (waiting) next.add(variantId);
        else next.delete(variantId);
        return next;
      }),
    /** A change is not on the server yet: the totals are old, and an order now would miss it. */
    saving: unsaved.size > 0 || sending,
  };
}

/**
 * A line's quantity while it is being changed: shown at once, sent 400 ms after the last tap
 * (signed in), or at once to the browser's cart (a guest, re-priced by the preview's own pause).
 * Leaving the page before that sends it at once: a tap is never lost. `cancel`: the line is going away.
 */
export function useLineQty(line: CartLine, mode: CartMode, { setQty, markUnsaved }: Pick<CartActions, "setQty" | "markUnsaved">) {
  const [draft, setDraft] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // Only the latest change clears the draft when its answer comes back.
  const sequence = useRef(0);

  const waiting = useRef<(() => void) | null>(null);

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      waiting.current?.();
    },
    [],
  );

  const change = (qty: number) => {
    if (mode === "guest") {
      setQty(line, qty);
      return;
    }
    setDraft(qty);
    markUnsaved(line.variant_id, true);
    clearTimeout(timer.current);
    const mine = ++sequence.current;
    const save = () => {
      waiting.current = null;
      void Promise.resolve(setQty(line, qty))
        .catch(() => undefined)
        .finally(() => {
          if (sequence.current !== mine) return;
          setDraft(null);
          markUnsaved(line.variant_id, false);
        });
    };
    waiting.current = save;
    timer.current = setTimeout(save, QTY_DEBOUNCE_MS);
  };
  const cancel = () => {
    clearTimeout(timer.current);
    waiting.current = null;
    sequence.current++;
    setDraft(null);
    markUnsaved(line.variant_id, false);
  };
  return { qty: mode === "user" ? (draft ?? line.qty) : line.qty, change, cancel };
}

export type CartActions = ReturnType<typeof useCartActions>;

/**
 * Runs once a page knows the session (CartSessionSync): signed in with a guest cart in the browser
 * means the customer just signed in or signed up, so the browser's cart is merged into the account
 * (POST /cart/merge: a variant in both keeps the larger quantity) and then emptied (contract).
 */
export function useMergeOnSignIn(signedIn: boolean) {
  const locale = useLocale() as Locale;
  const queryClient = useQueryClient();

  useEffect(() => {
    cartSession.set(signedIn ? "user" : "guest");
    if (!signedIn) {
      queryClient.removeQueries({ queryKey: ["cart", "account"] });
      return;
    }
    const items = localCart.getSnapshot();
    if (items.length === 0 || merging) return;
    merging = true;
    cartCall(locale, "/cart/merge", "POST", { items })
      .then((cart) => {
        queryClient.setQueryData(cartKeys.account(locale), cart);
        localCart.remove(items.map((item) => item.variant_id));
      })
      .catch((error: unknown) => {
        // A 401 makes this tab a guest; anything else: the browser keeps its cart and the next page tries again.
        onUnauthenticated(error);
      })
      .finally(() => {
        merging = false;
      });
  }, [signedIn, locale, queryClient]);
}

let merging = false;
