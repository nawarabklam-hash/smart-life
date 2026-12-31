import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { accountMetadata } from "@/features/account/metadata";
import { ProductRequestScreen } from "@/features/account/screens/AccountScreens";
import type { AppLocale } from "@/i18n/routing";

/** /{locale}/account/product-request (owner, 2026-12-30): ask for a product the store does not have. */
export async function generateMetadata(): Promise<Metadata> {
  return accountMetadata("productRequest", (await rootLocale()) as AppLocale);
}

export default async function ProductRequestPage({ searchParams }: PageProps<"/[locale]/account/product-request">) {
  return <ProductRequestScreen locale={(await rootLocale()) as AppLocale} searchParams={searchParams} />;
}
