import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { AccountTabFallback } from "@/features/account/components/AccountTab";
import { BottomBarAccount } from "@/features/account/components/HeaderAccount";
import { getPublicSettings } from "@/features/settings/services";
import type { AppLocale } from "@/i18n/routing";
import { whatsappLink } from "@/lib/links";
import { BottomNav } from "./BottomNav";
import { bottomNavItem } from "./bottom-nav-styles";
import { ExchangeRate } from "./ExchangeRate";
import { FooterPages } from "./FooterPages";

/** Server side of the phone bottom bar: reads the cached settings and renders the "More" sheet's parts. */
export async function MobileNav({ locale }: { locale: AppLocale }) {
  const [t, settings] = await Promise.all([getTranslations("Shell"), getPublicSettings(locale)]);
  return (
    <BottomNav
      whatsapp={whatsappLink(settings.store.whatsapp)}
      pages={<FooterPages pages={settings.pages} label={t("footer.pages")} variant="list" />}
      rate={<ExchangeRate currency={settings.currency} locale={locale} />}
      account={
        // Per request (the session cookie): until it is known, the guest tab.
        <Suspense fallback={<AccountTabFallback itemClassName={bottomNavItem} />}>
          <BottomBarAccount locale={locale} itemClassName={bottomNavItem} />
        </Suspense>
      }
    />
  );
}
