import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { getTranslations } from "next-intl/server";
import { OrderScreen } from "@/features/orders/screens/OrderScreens";
import type { AppLocale } from "@/i18n/routing";

/** /{locale}/account/orders/{number} (TD §8.1): private, never indexed. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Orders.detail");
  return { title: t("title"), robots: { index: false, follow: false } };
}

export default async function OrderPage({ params }: PageProps<"/[locale]/account/orders/[number]">) {
  return <OrderScreen locale={(await rootLocale()) as AppLocale} params={params} />;
}
