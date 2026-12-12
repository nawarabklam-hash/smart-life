import "server-only";
import { apiGet } from "@/lib/api/server";
import type { ItemResponse } from "@/lib/api/types";
import { adminLocale } from "../i18n";
import type { AdminPage, PageKey } from "./schemas";

/* Static pages (SRS §6.11): per request with the admin's token, never "use cache". */

/** GET /admin/pages: the four pages, with their titles and when they were last saved. */
export async function listPages(token: string): Promise<AdminPage[]> {
  const response = await apiGet<{ data: AdminPage[] }>({ path: "/admin/pages", locale: adminLocale, token });
  return response.data;
}

/** GET /admin/pages/{key}: a page never saved comes back with its default title and empty content. */
export async function getPage(token: string, key: PageKey): Promise<AdminPage> {
  const response = await apiGet<ItemResponse<AdminPage>>({ path: `/admin/pages/${key}`, locale: adminLocale, token });
  return response.data;
}
