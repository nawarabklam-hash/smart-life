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
