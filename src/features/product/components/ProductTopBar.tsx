"use client";

import { ArrowLeft, ArrowRight, Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { LogoHorizontal } from "@/components/ui/LogoHorizontal";
import { Link, useRouter } from "@/i18n/navigation";
import { links } from "@/lib/links";

const iconButton =
  "grid size-11 place-items-center rounded-full text-fg hover:bg-surface-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary";

/**
 * The product page's own phone header (owner's product spec): Back at the start (its arrow follows
 * the direction), the logo in the middle, search at the end. The store header steps aside on phones
 * on this page (globals.css). Back goes to the previous page; a page opened on its own (a new tab,
 * a shared link) has none, so it goes to the product's category.
 */
export function ProductTopBar({ fallbackHref, storeName }: { fallbackHref: string; storeName: string }) {
  const t = useTranslations("Product");
  const router = useRouter();

  const back = () => {
    if (window.history.length > 1) router.back();
    else router.push(fallbackHref);
  };

  return (
    <div className="sticky top-0 z-40 border-b border-border bg-surface lg:hidden">
      <div className="grid h-14 grid-cols-[auto_1fr_auto] items-center px-2">
        <button type="button" onClick={back} aria-label={t("back")} className={iconButton}>
          <ArrowRight className="size-6 ltr:hidden" aria-hidden />
          <ArrowLeft className="size-6 rtl:hidden" aria-hidden />
        </button>
        <Link
          href={links.home()}
          className="justify-self-center rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
        >
          <LogoHorizontal className="h-7" title={storeName} />
        </Link>
        <Link href={links.search()} aria-label={t("search")} className={iconButton}>
          <Search className="size-6" aria-hidden />
        </Link>
      </div>
    </div>
  );
}
