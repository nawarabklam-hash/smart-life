import "server-only";
import { notFound } from "next/navigation";
import { requireAbilityWith } from "@/features/admin/auth/session";
import { apiGet } from "@/lib/api/server";
import { adminLocale } from "../i18n";
import type { AdminReview } from "./schemas";

/* Customer reviews (owner, 2026-12-30): per request with the admin's token, never "use cache". */

async function listReviews(token: string): Promise<AdminReview[]> {
  const response = await apiGet<{ data: AdminReview[] }>({ path: "/admin/testimonials", locale: adminLocale, token });
  return response.data;
}

/** Every review in the saved order, active or not. Needs content.manage, checked on the server first. */
export async function loadReviews(): Promise<AdminReview[]> {
  return (await requireAbilityWith("content.manage", listReviews)).data;
}

/** One review from the list (no GET by id). An unknown id, or one that is not a number, is a 404. */
export async function loadReview(params: Promise<{ id: string }>): Promise<AdminReview> {
  const { id } = await params;
  const review = (await loadReviews()).find((item) => String(item.id) === id);
  if (!review) notFound();
  return review;
}
