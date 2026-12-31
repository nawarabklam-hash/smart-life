"use client";

import { useMutation } from "@tanstack/react-query";
import type { AnnouncementSettings } from "@/lib/announcement";
import { clientFetch } from "@/lib/api/client";
import type { ItemResponse } from "@/lib/api/types";

/** PUT /admin/settings/announcement: the whole group. The server then refreshes the store (tag `settings`). */
export function useSaveAnnouncement() {
  return useMutation({
    mutationFn: async (input: AnnouncementSettings) => {
      const response = await clientFetch<ItemResponse<AnnouncementSettings>>({ bff: "/api/admin", path: "/settings/announcement", method: "PUT", body: input });
      return response.data;
    },
  });
}
