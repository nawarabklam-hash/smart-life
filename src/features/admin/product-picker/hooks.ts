"use client";

import { useQuery } from "@tanstack/react-query";
import { clientGet } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import type { ListResponse } from "@/lib/api/types";

type ProductItem = components["schemas"]["AdminProductListItem"];

/** GET /admin/products?q=: up to 8 products by name, model or barcode, for ProductPicker. */
export function useProductSearch(q: string) {
  return useQuery({
    queryKey: ["admin", "product-picker", q],
    queryFn: async () => {
      const response = await clientGet<ListResponse<ProductItem>>({ bff: "/api/admin", path: "/products", query: { q, per_page: 8 } });
      return response.data;
    },
    enabled: q.length > 0,
    staleTime: 30_000,
  });
}
