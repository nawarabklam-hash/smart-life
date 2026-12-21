"use client";

import { Ellipsis, House, LayoutGrid } from "lucide-react";
import { CartTab } from "@/features/cart/components/CartLinks";
import { useTranslations } from "next-intl";
import { Suspense, useState, type MouseEvent, type ReactNode } from "react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { BrandIcon } from "@/components/ui/BrandIcon";
import { Link, usePathname } from "@/i18n/navigation";
import { useTyping } from "@/hooks/use-typing";
import { links } from "@/lib/links";
import { cn } from "@/lib/utils";
import { bottomNavItem } from "./bottom-nav-styles";
import { LanguageChoice } from "./LanguageSwitch";
import { ThemeChoice } from "./ThemeToggle";


/**
 * Phone bottom bar (owner's store-shell spec): Home, Categories, Cart, My account, More. WhatsApp
 * (only with a number) is the first row inside "More". Always shown on phones, except while typing
 * (the keyboard is open). Not on desktop. `pages` is rendered on the server and shown inside the
 * "More" sheet; `account` is the per-request account tab, rendered on the server inside <Suspense>.
 * `data-shell="phone"`: the product page's buy bar and the cart's bar take its place (globals.css).
 */
export function BottomNav({ whatsapp, pages, account }: { whatsapp: string | null; pages: ReactNode; account: ReactNode }) {
  const t = useTranslations("Shell");
  const typing = useTyping();
  const [moreOpen, setMoreOpen] = useState(false);

  // A page link inside the sheet was followed: close the sheet.
  const closeOnLink = (event: MouseEvent<HTMLDivElement>) => {
    if ((event.target as Element).closest("a")) setMoreOpen(false);
  };

  return (
    <nav
      aria-label={t("mainNav")}
      data-shell="phone"
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface pb-[env(safe-area-inset-bottom,0px)] lg:hidden",
        typing && "hidden",
      )}
    >
      <ul className="mx-auto flex h-16 max-w-lg">
        {/* Reading the URL waits inside <Suspense> (Cache Components): until then no tab is marked. */}
        <Suspense fallback={<Tabs pathname={null} />}>
          <CurrentTabs />
        </Suspense>
        <li className="flex flex-1">{account}</li>
        <li className="flex flex-1">
          <BottomSheet
            open={moreOpen}
            onOpenChange={setMoreOpen}
            triggerClassName={cn(bottomNavItem, "w-full", moreOpen ? "font-bold text-primary" : "text-fg-muted")}
            trigger={
              <>
                <Ellipsis className="size-6" aria-hidden />
                {t("more")}
              </>
            }
            title={t("more")}
            closeLabel={t("close")}
          >
            <div className="space-y-5" onClick={closeOnLink}>
              {whatsapp ? (
                <a
                  href={whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-11 items-center gap-3 rounded-card bg-surface-muted px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <BrandIcon name="whatsapp" className="size-6" />
                  {t("whatsappLabel")}
                </a>
              ) : null}
              {pages}
              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-fg-muted">{t("language.title")}</h3>
                <LanguageChoice />
              </section>
              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-fg-muted">{t("theme.title")}</h3>
                <ThemeChoice />
              </section>
            </div>
          </BottomSheet>
        </li>
      </ul>
    </nav>
  );
}

function CurrentTabs() {
  return <Tabs pathname={usePathname()} />;
}

function Tabs({ pathname }: { pathname: string | null }) {
  const t = useTranslations("Shell");
  const tabs = [
    { href: links.home(), label: t("home"), Icon: House, active: pathname === links.home() },
    {
      href: links.categories(),
      label: t("categories"),
      Icon: LayoutGrid,
      active: pathname === links.categories() || Boolean(pathname?.startsWith("/c/")),
    },
  ];

  return (
    <>
      {tabs.map(({ href, label, Icon, active }) => (
        <li key={href} className="flex flex-1">
          <Link
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(bottomNavItem, active ? "font-bold text-primary" : "text-fg-muted")}
          >
            <Icon className="size-6" aria-hidden />
            {label}
          </Link>
        </li>
      ))}
      <li className="flex flex-1">
        <CartTab active={pathname === links.cart()} itemClassName={bottomNavItem} />
      </li>
    </>
  );
}
