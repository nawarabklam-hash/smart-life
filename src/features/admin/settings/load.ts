import "server-only";
import { requireAbilityWith } from "@/features/admin/auth/session";

/**
 * The settings page is the owner's (ability settings.manage), checked on the server before anything shows;
 * `load` (the screen's data) starts together with the check.
 */
export async function loadForSettings<T>(load: (token: string) => Promise<T>): Promise<T> {
  return (await requireAbilityWith("settings.manage", load)).data;
}
