import { z } from "zod";
import type { components } from "@/lib/api/schema";

export type StaffMember = components["schemas"]["StaffMember"];

/** The new-staff form (POST /admin/staff). Messages are keys under Staff.form; the server checks again. */
export const staffFormSchema = z.object({
  name: z.string().trim().min(1, "nameRequired").max(120, "tooLong"),
  email: z.string().trim().min(1, "emailRequired").max(190, "tooLong").pipe(z.email("emailInvalid")),
});
export type StaffForm = z.infer<typeof staffFormSchema>;

/**
 * A member's state on the page (owner's design): "pending" while the invite waits (no password set
 * yet), so such an account never shows as active; "active" once it has a password; "disabled".
 */
export type StaffState = "pending" | "active" | "disabled";

export function staffState(member: StaffMember): StaffState {
  if (member.status === "disabled") return "disabled";
  return member.has_password === false ? "pending" : "active";
}

/** The tabs (?tab=): every account, waiting invites, disabled accounts. */
export const staffTabs = ["all", "pending", "disabled"] as const;
export type StaffTab = (typeof staffTabs)[number];

export function parseStaffTab(value: string | string[] | undefined): StaffTab {
  const tab = Array.isArray(value) ? value[0] : value;
  return staffTabs.find((name) => name === tab) ?? "all";
}

export function staffHref(tab: StaffTab): string {
  return tab === "all" ? "/admin/staff" : `/admin/staff?tab=${tab}`;
}
