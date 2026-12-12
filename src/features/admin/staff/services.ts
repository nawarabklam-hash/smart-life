import "server-only";
import { apiGet } from "@/lib/api/server";
import { adminLocale } from "../i18n";
import type { StaffMember } from "./schemas";

/** GET /admin/staff: every staff account (the owner is not in it). Per request, never "use cache". */
export async function listStaff(token: string): Promise<StaffMember[]> {
  const response = await apiGet<{ data: StaffMember[] }>({ path: "/admin/staff", locale: adminLocale, token });
  return response.data;
}
