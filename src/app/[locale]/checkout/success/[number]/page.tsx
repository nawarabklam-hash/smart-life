import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { getTranslations } from "next-intl/server";
import { SuccessScreen } from "@/features/orders/screens/OrderScreens";
import type { AppLocale } from "@/i18n/routing";

/** /{locale}/checkout/success/{number} (TD §8.1): private, never indexed. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Orders.success");
  return { title: t("title"), robots: { index: false, follow: false } };
}

export default async function SuccessPage({ params }: PageProps<"/[locale]/checkout/success/[number]">) {
  return <SuccessScreen locale={(await rootLocale()) as AppLocale} params={params} />;
}
