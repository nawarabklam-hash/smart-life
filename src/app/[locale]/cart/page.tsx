import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { getTranslations } from "next-intl/server";
import { CartScreen } from "@/features/cart/screens/CartScreen";
import { getPublicSettings } from "@/features/settings/services";
import type { AppLocale } from "@/i18n/routing";

/** /{locale}/cart (TD §8.1). Private to each visitor: never indexed. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Cart");
  return { title: t("title"), robots: { index: false, follow: false } };
}

export default async function CartPage() {
  // The enabled payment methods, for the desktop summary: public and cached (a guest has no token for payment-info).
  const settings = await getPublicSettings((await rootLocale()) as AppLocale);
  return <CartScreen paymentMethods={settings.payment_methods} />;
}
