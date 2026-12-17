import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { accountMetadata } from "@/features/account/metadata";
import { AccountHomeScreen } from "@/features/account/screens/AccountScreens";
import type { AppLocale } from "@/i18n/routing";

/** /{locale}/account (TD §8.1). */
export async function generateMetadata(): Promise<Metadata> {
  return accountMetadata("home", (await rootLocale()) as AppLocale);
}

export default async function AccountPage() {
  return <AccountHomeScreen locale={(await rootLocale()) as AppLocale} />;
}
