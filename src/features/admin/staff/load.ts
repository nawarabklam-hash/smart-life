import "server-only";
import { requireAbilityWith } from "@/features/admin/auth/session";

/**
 * The staff page is the owner's (SRS §4.5, ability staff.manage), checked on the server before anything shows;
 * `load` (the screen's data) starts together with the check.
 */
export async function staffAccess<T>(load: (token: string) => Promise<T>) {
  const { user: owner, data } = await requireAbilityWith("staff.manage", load);
  return { owner, data: await data };
}
