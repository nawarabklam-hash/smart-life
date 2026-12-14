"use client";

import { useMutation } from "@tanstack/react-query";
import { clientFetch } from "@/lib/api/client";
import type { ItemResponse } from "@/lib/api/types";
import type { AdminPage, PageInput, PageKey, StoreSettings } from "./schemas";

/** PUT /admin/pages/{key}: saves the whole page. The server cleans the HTML and returns what it kept. */
export function useSavePage(key: PageKey) {
  return useMutation({
    mutationFn: async (input: PageInput) => {
      const response = await clientFetch<ItemResponse<AdminPage>>({ bff: "/api/admin", path: `/pages/${key}`, method: "PUT", body: input });
      return response.data;
    },
  });
}

/** PUT /admin/settings/store: the contact page saves the whole store group (owner only). */
export function useSaveStoreContact() {
  return useMutation({
    mutationFn: async (input: StoreSettings) => {
      const response = await clientFetch<ItemResponse<StoreSettings>>({ bff: "/api/admin", path: "/settings/store", method: "PUT", body: input });
      return response.data;
    },
  });
}
