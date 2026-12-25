import "server-only";
import { notFound } from "next/navigation";
import { requireAbilityWith } from "@/features/admin/auth/session";

/**
 * Every banner screen needs content.manage (SRS §6.1), checked on the server before anything shows;
 * `load` (the screen's data) starts together with the check.
 */
export async function loadForBanners<T>(load: (token: string) => Promise<T>): Promise<T> {
  return (await requireAbilityWith("content.manage", load)).data;
}

/** A banner id from the URL: positive integers only, anything else is a 404 without asking the API. */
export async function bannerId(params: Promise<{ id: string }>): Promise<number> {
  const { id } = await params;
  if (!/^[1-9]\d{0,9}$/.test(id)) notFound();
  return Number(id);
}
