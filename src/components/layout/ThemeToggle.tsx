"use client";

import { Moon, Sun } from "lucide-react";
import { useTranslations } from "next-intl";
import { setTheme, useTheme, type Theme } from "@/hooks/use-theme";
import { cn } from "@/lib/utils";

/**
 * Desktop header button: ☾ in light mode, ☀ in dark mode. The icon follows the `dark` class with
 * CSS, so it is right from the first paint, before React knows the mode.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const t = useTranslations("Shell.theme");
  const toggle = () => setTheme(document.documentElement.classList.contains("dark") ? "light" : "dark");

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={t("toggle")}
      className={cn(
        "grid size-11 place-items-center rounded-full text-fg hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-primary",
        className,
      )}
    >
      <Moon className="size-5 dark:hidden" aria-hidden />
      <Sun className="hidden size-5 dark:block" aria-hidden />
    </button>
  );
}

/** ☀ Light | ☾ Dark side by side, the current one highlighted ("More" sheet). */
export function ThemeChoice() {
  const t = useTranslations("Shell.theme");
  const theme = useTheme();
  const options: ReadonlyArray<{ value: Theme; label: string; Icon: typeof Sun }> = [
    { value: "light", label: t("light"), Icon: Sun },
    { value: "dark", label: t("dark"), Icon: Moon },
  ];

  return (
    <div role="group" aria-label={t("title")} className="grid grid-cols-2 gap-1 rounded-full border border-border p-1">
      {options.map(({ value, label, Icon }) => {
        const current = value === theme;
        return (
          <button
            key={value}
            type="button"
            onClick={() => setTheme(value)}
            aria-pressed={current}
            className={cn(
              "flex min-h-11 items-center justify-center gap-2 rounded-full text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary",
              current ? "bg-brand-soft text-primary-on-soft" : "text-fg hover:bg-surface-muted",
            )}
          >
            <Icon className="size-4" aria-hidden />
            {label}
          </button>
        );
      })}
    </div>
  );
}
