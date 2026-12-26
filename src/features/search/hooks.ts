"use client";

import { useQuery } from "@tanstack/react-query";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import type { AppLocale } from "@/i18n/routing";
import { clientGet } from "@/lib/api/client";
import type { ItemResponse, ProductCard } from "@/lib/api/types";

/** Only show results for the current text. Prices depend on the session, so discard inactive queries. */
export function useSearchSuggestions(locale: AppLocale, text: string, open: boolean) {
  const term = text.trim();
  const settled = useDebouncedValue(term, 250);
  const q = open && term === settled && term.length >= 2 && term.length <= 100 ? term : "";
  const result = useQuery({
    queryKey: ["search-suggest", locale, q],
    enabled: Boolean(q),
    gcTime: 0,
    retry: false,
    queryFn: async () => {
      const response = await clientGet<ItemResponse<ProductCard[]>>({
        bff: "/api/proxy",
        path: "/search/suggest",
        locale,
        query: { q },
      });
      return response.data.slice(0, 8);
    },
  });
  return result.data ?? [];
}
