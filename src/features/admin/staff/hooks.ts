"use client";

import { useMutation } from "@tanstack/react-query";
import { clientFetch } from "@/lib/api/client";
import type { ItemResponse } from "@/lib/api/types";
import type { StaffMember } from "./schemas";

/*
 * Staff writes (SRS §4.5) through the admin BFF. The screen is a Server Component, so callers refresh
 * after success; nothing is cached on the client.
 */

/** POST /admin/staff: the new account gets an email to set its password (valid 48 hours). */
export function useAddStaff() {
  return useMutation({
    mutationFn: async (input: { name: string; email: string }) => {
      const response = await clientFetch<ItemResponse<StaffMember>>({ bff: "/api/admin", path: "/staff", method: "POST", body: input });
      return response.data;
    },
  });
}

export type StaffAction = "disable" | "enable" | "resend";

/**
 * POST /admin/staff/{id}/disable | enable | resend-invite. A move the current state does not allow
 * (already disabled, invite to someone with a password) is 409 STATE_CONFLICT.
 */
export function useStaffAction(id: number) {
  return useMutation({
    mutationFn: (action: StaffAction) =>
      clientFetch<unknown>({
        bff: "/api/admin",
        path: `/staff/${id}/${action === "resend" ? "resend-invite" : action}`,
        method: "POST",
      }),
  });
}

/** PATCH /admin/staff/{id}: correct a waiting invite's name or email (REQ13 19). 409 once it has a password. */
export function useEditInvite(id: number) {
  return useMutation({
    mutationFn: async (input: { name: string; email: string }) => {
      const response = await clientFetch<ItemResponse<StaffMember>>({ bff: "/api/admin", path: `/staff/${id}`, method: "PATCH", body: input });
      return response.data;
    },
  });
}

/** DELETE /admin/staff/{id}: cancel a waiting invite (REQ13 20). */
export function useCancelInvite(id: number) {
  return useMutation({
    mutationFn: () => clientFetch<unknown>({ bff: "/api/admin", path: `/staff/${id}`, method: "DELETE" }),
  });
}

/**
 * POST /admin/staff/{id}/invite-link: a new invite link to copy (REQ13 22). It sets the account's
 * password, so it is never kept or logged here, and each call ends the one before.
 */
export function useInviteLink(id: number) {
  return useMutation({
    gcTime: 0,
    mutationFn: async () => {
      const response = await clientFetch<ItemResponse<{ url: string; expires_at: string }>>({
        bff: "/api/admin",
        path: `/staff/${id}/invite-link`,
        method: "POST",
      });
      return response.data;
    },
  });
}
