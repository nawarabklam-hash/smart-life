"use client";

import { useMutation } from "@tanstack/react-query";
import { clientFetch } from "@/lib/api/client";
import type { ItemResponse } from "@/lib/api/types";
import type { AdminPage, PageInput, PageKey } from "./schemas";

/** PUT /admin/pages/{key}: saves the whole page. The server cleans the HTML and returns what it kept. */
export function useSavePage(key: PageKey) {
  return useMutation({
    mutationFn: async (input: PageInput) => {
      const response = await clientFetch<ItemResponse<AdminPage>>({ bff: "/api/admin", path: `/pages/${key}`, method: "PUT", body: input });
      return response.data;
    },
  });
}
