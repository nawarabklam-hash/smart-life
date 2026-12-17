import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { AccountSide } from "@/features/account/screens/AccountScreens";
import type { AppLocale } from "@/i18n/routing";

/**
 * /{locale}/account/*: the side column (desktop, section pages) beside the page. The session is
 * checked per request, so the column waits inside <Suspense>; each page checks it again itself.
 */
export default async function AccountLayout({ children }: LayoutProps<"/[locale]/account">) {
  const locale = (await rootLocale()) as AppLocale;
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 lg:flex lg:gap-8 lg:px-6 lg:py-10">
      <Suspense fallback={null}>
        <AccountSide locale={locale} />
      </Suspense>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
