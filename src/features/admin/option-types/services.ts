import "server-only";
import { notFound } from "next/navigation";
import { apiGet } from "@/lib/api/server";
import { adminLocale } from "../i18n";
import type { AdminOptionType } from "./schemas";

/* Option types (SRS §6.6): per request with the admin's token, never "use cache". */

/** GET /admin/option-types: every type in the saved order, with its values and their product counts. */
export async function listOptionTypes(token: string): Promise<AdminOptionType[]> {
  const response = await apiGet<{ data: AdminOptionType[] }>({ path: "/admin/option-types", locale: adminLocale, token });
  return response.data;
}

/**
 * One type with its values. The contract has no GET for a single type, so it is taken from the list
 * (a short one); an unknown id renders the panel's not-found page.
 */
export async function getOptionType(token: string, id: number): Promise<AdminOptionType> {
  const type = (await listOptionTypes(token)).find((item) => item.id === id);
  if (!type) notFound();
  return type;
}
