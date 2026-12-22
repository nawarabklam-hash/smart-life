import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { apiGet } from "@/lib/api/server";
import type { CategoryNode, Locale } from "@/lib/api/types";

/**
 * GET /categories: the visible category tree (main categories with their children), in the
 * server's order. No token, so it is cached like the catalog (10 minutes, TD §8.2). The backend
 * revalidates category lists with `home` (contract x-revalidate).
 */
export async function getCategoryTree(locale: Locale): Promise<CategoryNode[]> {
  "use cache";
  cacheLife({ revalidate: 600 });
  cacheTag("home");
  const response = await apiGet<{ data: CategoryNode[] }>({ path: "/categories", locale });
  return response.data;
}
