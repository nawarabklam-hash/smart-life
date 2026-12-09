"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { clientFetch, clientGet } from "@/lib/api/client";
import type { PaginationMeta } from "@/lib/api/types";
import { notificationKeys } from "./keys";
import type { AdminNotification } from "./schemas";
import { playChime } from "./sound";

/** SRS §6.3: notifications refresh every 30 seconds while the panel is open. */
const POLL_MS = 30_000;
/** How many notifications the bell keeps in memory (the newest). */
const MAX_ITEMS = 50;

type NotificationsResponse = { data: AdminNotification[]; meta: PaginationMeta & { unread_count: number } };

export type NotificationsState = {
  items: AdminNotification[];
  /** The account's total unread count, from the server (not limited to `items`). */
  unread: number;
};

/**
 * The bell's list. The first call loads the newest page; every poll after it asks only for
 * notifications newer than the newest one shown (`after_id`, per the contract) and adds them on top.
 * A new `order.created` plays the chime (unless the user turned it off).
 * Polls also run while the tab is in the background, so the sound still reaches the owner.
 */
export function useNotifications() {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: notificationKeys.list,
    queryFn: async (): Promise<NotificationsState> => {
      const before = queryClient.getQueryData<NotificationsState>(notificationKeys.list);
      const afterId = before?.items[0]?.id;

      const response = await clientGet<NotificationsResponse>({
        bff: "/api/admin",
        path: "/notifications",
        query: { after_id: afterId },
      });

      // Read the cache again: a "mark read" may have changed it while this call was running.
      const current = queryClient.getQueryData<NotificationsState>(notificationKeys.list);
      if (!current) return { items: response.data, unread: response.meta.unread_count };

      const known = new Set(current.items.map((item) => item.id));
      const fresh = response.data.filter((item) => !known.has(item.id));
      if (fresh.some((item) => item.type === "order.created")) playChime();

      return { items: [...fresh, ...current.items].slice(0, MAX_ITEMS), unread: response.meta.unread_count };
    },
    refetchInterval: POLL_MS,
    refetchIntervalInBackground: true,
  });
}

/** Marks one notification read (optimistic: the dot and the count update at once). */
export function useMarkNotificationRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) =>
      clientFetch<void>({ bff: "/api/admin", path: `/notifications/${id}/read`, method: "POST" }),
    onMutate: (id) => {
      queryClient.setQueryData<NotificationsState>(notificationKeys.list, (state) => {
        if (!state) return state;
        const target = state.items.find((item) => item.id === id);
        if (!target || target.read_at) return state;
        const readAt = new Date().toISOString();
        return {
          items: state.items.map((item) => (item.id === id ? { ...item, read_at: readAt } : item)),
          unread: Math.max(0, state.unread - 1),
        };
      });
    },
  });
}

/** "Mark all as read" (optimistic). */
export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => clientFetch<void>({ bff: "/api/admin", path: "/notifications/read-all", method: "POST" }),
    onMutate: () => {
      const readAt = new Date().toISOString();
      queryClient.setQueryData<NotificationsState>(notificationKeys.list, (state) =>
        state ? { items: state.items.map((item) => ({ ...item, read_at: item.read_at ?? readAt })), unread: 0 } : state,
      );
    },
  });
}
