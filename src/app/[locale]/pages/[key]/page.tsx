import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { generatePageMetadata } from "@/features/pages/metadata";
import { StaticPageScreen } from "@/features/pages/screens/StaticPageScreen";
import { isPageKey, pageKeys } from "@/features/pages/keys";
import type { AppLocale } from "@/i18n/routing";

/** /{locale}/pages/{key}: about, contact, warranty, terms (contract PageKey; email links use this path). */
export function generateStaticParams() {
  return pageKeys.map((key) => ({ key }));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/pages/[key]">): Promise<Metadata> {
  const { key } = await params;
  if (!isPageKey(key)) return {};
  return generatePageMetadata(key, (await rootLocale()) as AppLocale);
}

export default async function StaticPageRoute({ params }: PageProps<"/[locale]/pages/[key]">) {
  const { key } = await params;
  if (!isPageKey(key)) notFound();
  return <StaticPageScreen pageKey={key} locale={(await rootLocale()) as AppLocale} />;
}
