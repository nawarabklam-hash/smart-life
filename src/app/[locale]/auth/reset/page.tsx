import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { authMetadata } from "@/features/account/metadata";
import { ResetPasswordScreen } from "@/features/account/screens/AuthScreens";
import type { AppLocale } from "@/i18n/routing";

/** /{locale}/auth/reset (TD §8.1). */
export async function generateMetadata(): Promise<Metadata> {
  return authMetadata("reset", (await rootLocale()) as AppLocale);
}

export default function ResetPasswordPage({ searchParams }: PageProps<"/[locale]/auth/reset">) {
  return <ResetPasswordScreen searchParams={searchParams} />;
}
