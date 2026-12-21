import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { getTranslations } from "next-intl/server";
import { CheckoutScreen } from "@/features/checkout/screens/CheckoutScreen";
import type { AppLocale } from "@/i18n/routing";

/** /{locale}/checkout (TD §8.1). Private to each customer: never indexed. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Checkout");
  return { title: t("title"), robots: { index: false, follow: false } };
}

export default async function CheckoutPage() {
  return <CheckoutScreen locale={(await rootLocale()) as AppLocale} />;
}
