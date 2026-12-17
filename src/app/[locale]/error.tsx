"use client";

import { useTranslations } from "next-intl";
import { buttonStyles } from "@/components/ui/button-styles";
import { Link } from "@/i18n/navigation";
import { links } from "@/lib/links";

/**
 * Store error screen (CLAUDE.md, Errors: 5xx / network). The header and footer stay. "Try again"
 * fetches and renders this page's content again, without leaving the page.
 */
export default function StoreError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const t = useTranslations("Errors");
  return (
    <section className="mx-auto flex max-w-xl flex-col items-center px-4 py-16 text-center lg:py-24" role="alert">
      <h1 className="text-2xl font-bold">{t("errorTitle")}</h1>
      <p className="mt-3 text-fg-muted">{t("errorText")}</p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <button type="button" onClick={() => retry()} className={buttonStyles()}>
          {t("retry")}
        </button>
        <Link href={links.home()} className={buttonStyles({ variant: "ghost" })}>
          {t("backHome")}
        </Link>
      </div>
    </section>
  );
}
