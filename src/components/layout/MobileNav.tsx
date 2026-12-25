import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { AccountTabFallback } from "@/features/account/components/AccountTab";
import { BottomBarAccount } from "@/features/account/components/HeaderAccount";
import { getPublicSettings } from "@/features/settings/services";
import type { AppLocale } from "@/i18n/routing";
import { whatsappLink } from "@/lib/links";
import { BrandIcon } from "@/components/ui/BrandIcon";
import { BottomNav } from "./BottomNav";
import { bottomNavItem } from "./bottom-nav-styles";
import { FooterPages } from "./FooterPages";

/** Server side of the phone bottom bar: reads the cached settings and renders the "More" sheet's parts. */
export async function MobileNav({ locale }: { locale: AppLocale }) {
  const [t, settings] = await Promise.all([getTranslations("Shell"), getPublicSettings(locale)]);
  const whatsapp = whatsappLink(settings.store.whatsapp);
  return (
    <BottomNav
      whatsapp={
        whatsapp ? (
          <a
            href={whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-11 items-center gap-3 rounded-card bg-surface-muted px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary"
          >
            <BrandIcon name="whatsapp" className="size-6" />
            {t("whatsappLabel")}
          </a>
        ) : null
      }
      pages={<FooterPages pages={settings.pages} label={t("footer.pages")} variant="list" />}
      account={
        // Per request (the session cookie): until it is known, the guest tab.
        <Suspense fallback={<AccountTabFallback itemClassName={bottomNavItem} />}>
          <BottomBarAccount locale={locale} itemClassName={bottomNavItem} />
        </Suspense>
      }
    />
  );
}
