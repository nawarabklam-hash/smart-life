import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { generateProductMetadata } from "@/features/product/metadata";
import { ProductScreen } from "@/features/product/screens/ProductScreen";
import type { AppLocale } from "@/i18n/routing";

/**
 * /{locale}/p/{slug}: the product page (TD §8.1). The slug and `?variant=` are known per request,
 * so the page streams inside this route's loading.tsx (Cache Components); its data is cached.
 */
export async function generateMetadata({ params }: PageProps<"/[locale]/p/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  return generateProductMetadata(slug, (await rootLocale()) as AppLocale);
}

export default async function ProductRoute({ params, searchParams }: PageProps<"/[locale]/p/[slug]">) {
  const [{ slug }, { variant }] = await Promise.all([params, searchParams]);
  return <ProductScreen slug={slug} locale={(await rootLocale()) as AppLocale} variant={variant} />;
}
