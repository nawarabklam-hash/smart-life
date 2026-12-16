import "server-only";
import { notFound } from "next/navigation";
import { apiGet } from "@/lib/api/server";
import { adminLocale } from "../i18n";
import type { AdminDistrict, AdminGovernorate, CustomDistrict } from "./schemas";

/* Locations (SRS §6.10): per request with the admin's token, never "use cache". */

/** GET /admin/governorates: all of them, in their order, with the delivery switch. */
export async function listGovernorates(token: string): Promise<AdminGovernorate[]> {
  const response = await apiGet<{ data: AdminGovernorate[] }>({ path: "/admin/governorates", locale: adminLocale, token });
  return [...response.data].sort((a, b) => a.sort - b.sort);
}

/** One governorate. The contract has no GET for a single one, so it is picked from the list. */
export async function getGovernorate(token: string, id: number): Promise<AdminGovernorate> {
  const governorate = (await listGovernorates(token)).find((item) => item.id === id);
  if (!governorate) notFound();
  return governorate;
}

/** GET /admin/districts?governorate_id=: visible and hidden, in their order. */
export async function listDistricts(token: string, governorateId: number): Promise<AdminDistrict[]> {
  const response = await apiGet<{ data: AdminDistrict[] }>({
    path: "/admin/districts",
    locale: adminLocale,
    token,
    query: { governorate_id: governorateId },
  });
  return [...response.data].sort((a, b) => a.sort - b.sort);
}

/** GET /admin/districts/custom: districts customers typed with "another district", most used first; `ignored`: the hidden ones only. */
export async function listCustomDistricts(token: string, governorateId?: number, ignored = false): Promise<CustomDistrict[]> {
  const response = await apiGet<{ data: CustomDistrict[] }>({
    path: "/admin/districts/custom",
    locale: adminLocale,
    token,
    query: { governorate_id: governorateId, ignored: ignored ? 1 : undefined },
  });
  return response.data;
}
