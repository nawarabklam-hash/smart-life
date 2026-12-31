import { cacheLife } from "next/cache";
import { getTranslations } from "next-intl/server";
import { BrandIcon } from "@/components/ui/BrandIcon";
import { getPublicSettings } from "@/features/settings/services";
import type { AppLocale } from "@/i18n/routing";
import { developer } from "@/lib/credit";
import { links } from "@/lib/links";
import { FooterPages } from "./FooterPages";

/** The copyright year, cached (Cache Components does not allow reading the clock outside a cache). */
async function currentYear(): Promise<number> {
  "use cache";
  cacheLife("hours");
  return new Date().getFullYear();
}

/**
 * Small store footer (owner's store-shell spec): "All categories" then the page links, social icons,
 * the copyright and who built the store (owner's decision, 2026-12-28). No exchange rate: the store
 * shows pounds only (owner's decision, 2026-12-19). Store details (address, hours, map) live on the contact page.
 * Every part disappears when its data is empty. It keeps room at the bottom for the floating WhatsApp
 * button, and on phones for the bottom bar too.
 */
export async function SiteFooter({ locale }: { locale: AppLocale }) {
  const [t, settings, year] = await Promise.all([getTranslations("Shell"), getPublicSettings(locale), currentYear()]);
  const social = Object.entries(settings.store.social ?? {}).filter(([, url]) => Boolean(url));

  return (
    <footer className="mt-12 [body:has([data-page=home])_&]:mt-0 border-t border-border bg-surface pb-[calc(8.5rem+env(safe-area-inset-bottom,0px))] lg:pb-20">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-2 px-4 py-4 lg:flex-row lg:items-center lg:gap-6 lg:px-6">
        <FooterPages
          pages={settings.pages}
          label={t("footer.pages")}
          variant="row"
          lead={{ href: links.categories(), label: t("allCategories") }}
        />
        <div className="flex flex-wrap items-center justify-between gap-x-4 lg:ms-auto">
          {social.length > 0 ? (
            <ul aria-label={t("footer.social")} className="flex items-center gap-1 max-lg:-mx-3">
              {social.map(([network, url]) => (
                <li key={network}>
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={network.charAt(0).toUpperCase() + network.slice(1)}
                    className="grid size-11 place-items-center rounded-full text-fg-muted hover:bg-surface-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    <BrandIcon name={network} coloured className="size-6" />
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
          <div className="flex flex-wrap items-center gap-x-4 text-sm text-fg-muted max-lg:order-first">
            <p dir="auto">{t("footer.copyright", { year, store: settings.store.name })}</p>
            <a
              href={developer.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center rounded-sm underline underline-offset-4 hover:text-fg focus-visible:outline-2 focus-visible:outline-primary"
            >
              {t("footer.credit", { name: developer.name })}
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
