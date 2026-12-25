import "server-only";
import { notFound } from "next/navigation";
import { requireAbilityWith } from "@/features/admin/auth/session";

/**
 * Every locations screen needs locations.manage (SRS §6.1), checked on the server before anything shows;
 * `load` (the screen's data) starts together with the check.
 */
export async function loadForLocations<T>(load: (token: string) => Promise<T>): Promise<T> {
  return (await requireAbilityWith("locations.manage", load)).data;
}

/** A governorate id from the URL: positive integers only, anything else is a 404 without asking the API. */
export async function governorateId(params: Promise<{ id: string }>): Promise<number> {
  const { id } = await params;
  if (!/^[1-9]\d{0,9}$/.test(id)) notFound();
  return Number(id);
}
