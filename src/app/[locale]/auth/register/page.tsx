import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { authMetadata } from "@/features/account/metadata";
import { RegisterScreen } from "@/features/account/screens/AuthScreens";
import type { AppLocale } from "@/i18n/routing";

/** /{locale}/auth/register (TD §8.1). */
export async function generateMetadata(): Promise<Metadata> {
  return authMetadata("register", (await rootLocale()) as AppLocale);
}

export default async function RegisterPage({ searchParams }: PageProps<"/[locale]/auth/register">) {
  return <RegisterScreen locale={(await rootLocale()) as AppLocale} searchParams={searchParams} />;
}
