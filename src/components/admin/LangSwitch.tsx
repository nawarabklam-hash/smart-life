"use client";

import { cn } from "@/lib/utils";

export type Lang = "ar" | "en";

/**
 * عربي / English as two segments (owner's design): one language's fields at a time. `missing` puts
 * an amber dot on a language that still has nothing written.
 */
export function LangSwitch({
  lang,
  onChange,
  label,
  names,
  missing,
}: {
  lang: Lang;
  onChange: (lang: Lang) => void;
  label: string;
  names: Record<Lang, string>;
  missing?: { lang: Lang; label: string };
}) {
  return (
    <div role="group" aria-label={label} className="flex w-max gap-1 rounded-lg bg-card p-1 ring-1 ring-line">
      {(["ar", "en"] as const).map((key) => {
        const chosen = key === lang;
        return (
          <button
            key={key}
            type="button"
            aria-pressed={chosen}
            onClick={() => onChange(key)}
            className={cn(
              "flex h-8 items-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors duration-200 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
              chosen ? "bg-sec-solid text-white" : "text-chip-ink hover:bg-muted",
            )}
          >
            {missing?.lang === key ? <span className="size-2 rounded-full bg-amber" role="img" aria-label={missing.label} /> : null}
            {names[key]}
          </button>
        );
      })}
    </div>
  );
}
