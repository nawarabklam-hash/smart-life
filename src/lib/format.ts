import type { Money } from "@/lib/api/types";

/**
 * Display formatting (CLAUDE.md, Store rules). Latin digits in both languages.
 * Prices arrive from the server as final, rounded USD strings ("1000.00"): this only formats them,
 * it never rounds or computes. Show the result inside a `dir="ltr"` element.
 */
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const integer = new Intl.NumberFormat("en-US");

export function formatPrice(value: Money): string {
  return usd.format(Number(value));
}

export function formatCount(value: number): string {
  return integer.format(value);
}
