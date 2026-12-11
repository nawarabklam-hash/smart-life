import "server-only";
import { apiGet } from "@/lib/api/server";
import type { ItemResponse } from "@/lib/api/types";
import { adminLocale } from "../i18n";
import type { AdminCategory } from "./schemas";

/* Categories (SRS §6.6): per request with the admin's token, never "use cache". */

/** GET /admin/categories: the two-level tree, in the saved order, with product counts. */
export async function listCategoryTree(token: string): Promise<AdminCategory[]> {
  const response = await apiGet<{ data: AdminCategory[] }>({ path: "/admin/categories", locale: adminLocale, token });
  return response.data;
}

/** GET /admin/categories/{id}: an unknown id is a 404, which renders the panel's not-found page. */
export async function getCategory(token: string, id: number): Promise<AdminCategory> {
  const response = await apiGet<ItemResponse<AdminCategory>>({ path: `/admin/categories/${id}`, locale: adminLocale, token });
  return response.data;
}
