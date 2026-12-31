import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Suspense, ViewTransition } from "react";
import { AnnouncementBar } from "@/components/announcement/AnnouncementBar";
import { MobileNav } from "@/components/layout/MobileNav";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { RememberBrowse } from "@/components/layout/RememberBrowse";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { ThemeScript } from "@/components/layout/ThemeScript";
import { VisitorCount } from "@/components/layout/VisitorCount";
import { WhatsappButton } from "@/components/layout/WhatsappButton";
import { CartSession } from "@/features/cart/components/CartSession";
import { getClientMessages } from "@/i18n/client-messages";
import { directionOf, routing } from "@/i18n/routing";
import { Providers } from "@/app/providers";
import { countsVisitors } from "@/lib/analytics";
import { env } from "@/lib/env";
import { bodyFont } from "@/lib/fonts";
import "@/styles/globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadata");
  return {
    metadataBase: new URL(env.NEXT_PUBLIC_SITE_URL),
    title: { default: t("siteName"), template: `%s | ${t("siteName")}` },
    description: t("description"),
    manifest: "/manifest.webmanifest",
  };
}

/**
 * Store root layout (TD §8.2): language and direction, the mode set before the first paint, and
 * the shell from the owner's store-shell spec (header, phone bottom bar, footer) around every page,
 * including the not-found, error and loading screens.
 */
export default async function StoreLayout({ children }: LayoutProps<"/[locale]">) {
  const locale = await rootLocale();
  if (!hasLocale(routing.locales, locale)) notFound();
  const [t, messages] = await Promise.all([getTranslations("Shell"), getClientMessages()]);

  return (
    <html lang={locale} dir={directionOf(locale)} className={bodyFont.variable} suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body className="flex min-h-dvh flex-col">
        <NextIntlClientProvider messages={messages}>
          <Providers direction={directionOf(locale)}>
            <a
              href="#content"
              className="sr-only z-50 rounded-full bg-primary px-4 py-2 text-on-primary focus:not-sr-only focus:fixed focus:start-4 focus:top-4"
            >
              {t("skipToContent")}
            </a>
            <AnnouncementBar locale={locale} />
            <SiteHeader locale={locale} />
            <ViewTransition>
              <main id="content" className="flex-1 bg-linear-to-b from-brand-soft via-page via-40% to-page pb-12 dark:from-page">
                {children}
              </main>
            </ViewTransition>
            <SiteFooter locale={locale} />
            <WhatsappButton locale={locale} />
            <MobileNav locale={locale} />
            <RememberBrowse />
            {countsVisitors(env.NEXT_PUBLIC_SITE_URL) ? <VisitorCount /> : null}
            {/* Per request (the session cookie): which cart this browser uses, and the merge after sign-in. */}
            <Suspense fallback={null}>
              <CartSession />
            </Suspense>
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
