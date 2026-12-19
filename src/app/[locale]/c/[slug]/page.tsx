import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { generateCategoryMetadata } from "@/features/category/metadata";
import { CategoryScreen } from "@/features/category/screens/CategoryScreen";
import type { AppLocale } from "@/i18n/routing";

/**
 * /{locale}/c/{slug}: a category's products (TD §8.1). The slug and the filters are known per
 * request, so the page streams inside this route's loading.tsx (Cache Components); its data is cached.
 */
export async function generateMetadata({ params, searchParams }: PageProps<"/[locale]/c/[slug]">): Promise<Metadata> {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  return generateCategoryMetadata(slug, (await rootLocale()) as AppLocale, query);
}

export default async function CategoryRoute({ params, searchParams }: PageProps<"/[locale]/c/[slug]">) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  return <CategoryScreen slug={slug} locale={(await rootLocale()) as AppLocale} searchParams={query} />;
}
