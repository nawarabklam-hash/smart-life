import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { authMetadata } from "@/features/account/metadata";
import { ForgotPasswordScreen } from "@/features/account/screens/AuthScreens";
import type { AppLocale } from "@/i18n/routing";

/** /{locale}/auth/forgot (TD §8.1). */
export async function generateMetadata(): Promise<Metadata> {
  return authMetadata("forgot", (await rootLocale()) as AppLocale);
}

export default function ForgotPasswordPage({ searchParams }: PageProps<"/[locale]/auth/forgot">) {
  return <ForgotPasswordScreen searchParams={searchParams} />;
}
