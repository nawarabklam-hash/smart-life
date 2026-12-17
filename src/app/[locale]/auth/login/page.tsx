import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { authMetadata } from "@/features/account/metadata";
import { LoginScreen } from "@/features/account/screens/AuthScreens";
import type { AppLocale } from "@/i18n/routing";

/** /{locale}/auth/login (TD §8.1). */
export async function generateMetadata(): Promise<Metadata> {
  return authMetadata("login", (await rootLocale()) as AppLocale);
}

export default async function LoginPage({ searchParams }: PageProps<"/[locale]/auth/login">) {
  return <LoginScreen locale={(await rootLocale()) as AppLocale} searchParams={searchParams} />;
}
