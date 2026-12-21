import type { QuoteRequest } from "@/lib/api/types";

/** Query keys of the checkout feature. */
export const checkoutKeys = {
  all: ["checkout"] as const,
  quote: (locale: string, input: QuoteRequest | null) => ["checkout", "quote", locale, input] as const,
};
