import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { accountMetadata } from "@/features/account/metadata";
import { TraderScreen } from "@/features/account/screens/AccountScreens";
import type { AppLocale } from "@/i18n/routing";

/** /{locale}/account/trader (TD §8.1). */
export async function generateMetadata(): Promise<Metadata> {
  return accountMetadata("trader", (await rootLocale()) as AppLocale);
}

export default async function TraderPage() {
  return <TraderScreen locale={(await rootLocale()) as AppLocale} />;
}
