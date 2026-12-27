import type { components } from "@/lib/api/schema";

export type PageKey = components["schemas"]["PageKey"];

/** The four static pages (contract PageKey). Not server-only: next.config.ts uses it too. */
export const pageKeys: readonly PageKey[] = ["about", "contact", "warranty", "terms"];

export function isPageKey(value: string): value is PageKey {
  return (pageKeys as readonly string[]).includes(value);
}
