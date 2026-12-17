"use client";

import { useQuery } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import { clientGet } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import { accountKeys } from "./keys";

type District = components["schemas"]["District"];

/** GET /locations/governorates/{id}/districts (public) through the store BFF: a trader's district list at sign-up. */
export function useDistricts(governorateId: number | undefined) {
  const locale = useLocale() as "ar" | "en";
  return useQuery({
    queryKey: accountKeys.districts(locale, governorateId),
    enabled: governorateId !== undefined,
    staleTime: 60 * 60 * 1000,
    queryFn: async () => {
      const response = await clientGet<{ data: District[] }>({
        bff: "/api/proxy",
        path: `/locations/governorates/${governorateId}/districts`,
        locale,
      });
      return response.data;
    },
  });
}
