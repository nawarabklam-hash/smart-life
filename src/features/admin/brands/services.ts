import "server-only";
import { apiGet } from "@/lib/api/server";
import type { ItemResponse } from "@/lib/api/types";
import { adminLocale } from "../i18n";
import type { AdminBrand } from "./schemas";

/* Brands (SRS §6.6): per request with the admin's token, never "use cache". */

/** GET /admin/brands: every brand in the saved order, with product counts. */
export async function listBrands(token: string): Promise<AdminBrand[]> {
  const response = await apiGet<{ data: AdminBrand[] }>({ path: "/admin/brands", locale: adminLocale, token });
  return response.data;
}

/** GET /admin/brands/{id}: an unknown id is a 404, which renders the panel's not-found page. */
export async function getBrand(token: string, id: number): Promise<AdminBrand> {
  const response = await apiGet<ItemResponse<AdminBrand>>({ path: `/admin/brands/${id}`, locale: adminLocale, token });
  return response.data;
}
