"use client";

import { MAX_QTY } from "@/components/ui/QtyStepper";
import type { CartItemInput } from "@/lib/api/types";

/**
 * A guest's cart, kept in the browser (TD §8.2 "cart-local", contract: POST /cart/preview prices it).
 * Only `{ variant_id, qty }`: no price, no name, nothing private. Merged into the account cart after
 * sign-in (POST /cart/merge), then emptied. Shared by every open tab (the `storage` event).
 */

const STORAGE_KEY = "sl_cart";

/** Contract: a cart holds at most 50 different lines (cart notes T16); a line 1 to MAX_QTY pieces. */
export const MAX_LINES = 50;

const EMPTY: CartItemInput[] = [];
let items: CartItemInput[] = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function clampQty(qty: number): number {
  return Math.min(MAX_QTY, Math.max(1, Math.trunc(qty)));
}

/** What is stored, checked: anything malformed (an old format, a hand edit) is dropped, never trusted. */
function parse(raw: string | null): CartItemInput[] {
  if (!raw) return EMPTY;
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return EMPTY;
    const seen = new Set<number>();
    const result: CartItemInput[] = [];
    for (const entry of value) {
      if (typeof entry !== "object" || entry === null) continue;
      const { variant_id, qty } = entry as Record<string, unknown>;
      if (!Number.isInteger(variant_id) || !Number.isInteger(qty) || (variant_id as number) < 1 || seen.has(variant_id as number)) continue;
      seen.add(variant_id as number);
      result.push({ variant_id: variant_id as number, qty: clampQty(qty as number) });
      if (result.length === MAX_LINES) break;
    }
    return result;
  } catch {
    return EMPTY;
  }
}

function load() {
  if (loaded) return;
  loaded = true;
  try {
    items = parse(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    // Storage blocked (private mode on some browsers): the cart lives in memory for this tab.
    items = EMPTY;
  }
  window.addEventListener("storage", (event) => {
    if (event.key !== STORAGE_KEY) return;
    items = parse(event.newValue);
    listeners.forEach((listener) => listener());
  });
}

function save(next: CartItemInput[]) {
  items = next.length === 0 ? EMPTY : next;
  try {
    if (next.length === 0) window.localStorage.removeItem(STORAGE_KEY);
    else window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Full or blocked storage: keep it in memory.
  }
  listeners.forEach((listener) => listener());
}

/** For useSyncExternalStore. */
export const localCart = {
  subscribe(listener: () => void) {
    load();
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getSnapshot(): CartItemInput[] {
    load();
    return items;
  },
  getServerSnapshot(): CartItemInput[] {
    return EMPTY;
  },

  /** Adds to the line if it is there (capped at 999). "full": a 51st line is refused. */
  add(variantId: number, qty: number): "ok" | "full" {
    load();
    const existing = items.find((item) => item.variant_id === variantId);
    if (existing) {
      save(items.map((item) => (item.variant_id === variantId ? { ...item, qty: clampQty(item.qty + qty) } : item)));
      return "ok";
    }
    if (items.length >= MAX_LINES) return "full";
    save([...items, { variant_id: variantId, qty: clampQty(qty) }]);
    return "ok";
  },
  setQty(variantId: number, qty: number) {
    load();
    save(items.map((item) => (item.variant_id === variantId ? { ...item, qty: clampQty(qty) } : item)));
  },
  remove(variantIds: number[]) {
    load();
    save(items.filter((item) => !variantIds.includes(item.variant_id)));
  },
  /** Keeps only these lines (the server dropped the others: variants that no longer exist). */
  keepOnly(variantIds: number[]) {
    load();
    const kept = items.filter((item) => variantIds.includes(item.variant_id));
    if (kept.length !== items.length) save(kept);
  },
  clear() {
    load();
    save([]);
  },
};
