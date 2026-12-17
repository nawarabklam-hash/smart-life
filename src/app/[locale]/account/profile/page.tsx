import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { accountMetadata } from "@/features/account/metadata";
import { ProfileScreen } from "@/features/account/screens/AccountScreens";
import type { AppLocale } from "@/i18n/routing";

/** /{locale}/account/profile (TD §8.1). */
export async function generateMetadata(): Promise<Metadata> {
  return accountMetadata("profile", (await rootLocale()) as AppLocale);
}

export default async function ProfilePage() {
  return <ProfileScreen locale={(await rootLocale()) as AppLocale} />;
}
