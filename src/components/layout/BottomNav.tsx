"use client";

import { Ellipsis, House, LayoutGrid } from "lucide-react";
import { useTranslations } from "next-intl";
import { Suspense, useState, type MouseEvent, type ReactNode } from "react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { BrandIcon } from "@/components/ui/BrandIcon";
import { Link, usePathname } from "@/i18n/navigation";
import { useTyping } from "@/hooks/use-typing";
import { links } from "@/lib/links";
import { cn } from "@/lib/utils";
import { LanguageChoice } from "./LanguageSwitch";
import { ThemeChoice } from "./ThemeToggle";

const item =
  "flex min-h-11 flex-1 flex-col items-center justify-center gap-0.5 text-xs focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary";

/**
 * Phone bottom bar (owner's store-shell spec): Home, Categories, WhatsApp (only with a number),
 * More. Always shown on phones, except while typing (the keyboard is open). Not on desktop.
 * `pages` and `rate` are rendered on the server and shown inside the "More" sheet.
 */
export function BottomNav({ whatsapp, pages, rate }: { whatsapp: string | null; pages: ReactNode; rate: ReactNode }) {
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
        {whatsapp ? (
          <li className="flex flex-1">
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" aria-label={t("whatsappLabel")} className={cn(item, "text-fg-muted")}>
              <BrandIcon name="whatsapp" className="size-6" />
              {t("whatsapp")}
            </a>
          </li>
        ) : null}
        <li className="flex flex-1">
          <BottomSheet
            open={moreOpen}
            onOpenChange={setMoreOpen}
            triggerClassName={cn(item, "w-full", moreOpen ? "font-bold text-primary" : "text-fg-muted")}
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
              {pages}
              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-fg-muted">{t("language.title")}</h3>
                <LanguageChoice />
              </section>
              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-fg-muted">{t("theme.title")}</h3>
                <ThemeChoice />
              </section>
              {rate}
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

  return tabs.map(({ href, label, Icon, active }) => (
    <li key={href} className="flex flex-1">
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={cn(item, active ? "font-bold text-primary" : "text-fg-muted")}
      >
        <Icon className="size-6" aria-hidden />
        {label}
      </Link>
    </li>
  ));
}
