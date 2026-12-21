import type { CartItemInput } from "@/lib/api/types";

/** Query keys of the cart feature. */
export const cartKeys = {
  all: ["cart"] as const,
  account: (locale: string) => ["cart", "account", locale] as const,
  preview: (locale: string, items: CartItemInput[]) => ["cart", "preview", locale, items] as const,
};
