"use client";

import { useLocale, useTranslations } from "next-intl";
import { Suspense } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { cn } from "@/lib/utils";

/**
 * Opens the same page in the other language (/ar/... <-> /en/...), not the home page.
 * `short`: "EN" / "ع" (phone header). `long`: "English" / "العربية" (desktop header).
 */
export function LanguageSwitch(props: { variant: "short" | "long"; className?: string }) {
  // Reading the URL waits inside <Suspense> (Cache Components); meanwhile the link opens the other home.
  return (
    <Suspense fallback={<SwitchLink {...props} pathname="/" />}>
      <CurrentSwitchLink {...props} />
    </Suspense>
  );
}

function CurrentSwitchLink(props: { variant: "short" | "long"; className?: string }) {
  return <SwitchLink {...props} pathname={usePathname()} />;
}

function SwitchLink({ variant, className, pathname }: { variant: "short" | "long"; className?: string; pathname: string }) {
  const t = useTranslations("Shell.language");
  const locale = useLocale() as AppLocale;
  const other: AppLocale = locale === "ar" ? "en" : "ar";

  return (
    <Link
      href={pathname}
      locale={other}
      lang={other}
      hrefLang={other}
      aria-label={variant === "short" ? t("switchLabel") : undefined}
      className={cn(
        "inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-3 text-sm font-semibold text-fg hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-primary",
        className,
      )}
    >
      {variant === "short" ? t("switchShort") : t("switchLong")}
    </Link>
  );
}

/** The two languages side by side, the current one highlighted ("More" sheet). */
export function LanguageChoice() {
  const t = useTranslations("Shell.language");
  const locale = useLocale() as AppLocale;
  const pathname = usePathname();
  const options: ReadonlyArray<{ value: AppLocale; label: string }> = [
    { value: "ar", label: "العربية" },
    { value: "en", label: "English" },
  ];

  return (
    <div role="group" aria-label={t("title")} className="grid grid-cols-2 gap-1 rounded-full border border-border p-1">
      {options.map((option) => {
        const current = option.value === locale;
        return (
          <Link
            key={option.value}
            href={pathname}
            locale={option.value}
            lang={option.value}
            hrefLang={option.value}
            aria-current={current ? "true" : undefined}
            className={cn(
              "flex min-h-11 items-center justify-center rounded-full text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary",
              current ? "bg-brand-soft text-primary-on-soft" : "text-fg hover:bg-surface-muted",
            )}
          >
            {option.label}
          </Link>
        );
      })}
    </div>
  );
}
