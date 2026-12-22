import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { generateBrandMetadata } from "@/features/brand/metadata";
import { BrandScreen } from "@/features/brand/screens/BrandScreen";
import type { AppLocale } from "@/i18n/routing";

/**
 * /{locale}/b/{slug}: a brand's products (TD §8.1). The slug and the filters are known per request,
 * so the page streams inside this route's loading.tsx (Cache Components); its data is cached.
 */
export async function generateMetadata({ params, searchParams }: PageProps<"/[locale]/b/[slug]">): Promise<Metadata> {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  return generateBrandMetadata(slug, (await rootLocale()) as AppLocale, query);
}

export default async function BrandRoute({ params, searchParams }: PageProps<"/[locale]/b/[slug]">) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  return <BrandScreen slug={slug} locale={(await rootLocale()) as AppLocale} searchParams={query} />;
}
