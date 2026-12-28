"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Eye, ImageIcon, Monitor, Smartphone } from "lucide-react";
import { GroupIcon, groupHeadClass } from "@/components/admin/GroupHead";
import { cn } from "@/lib/utils";

const views = ["desktop", "mobile"] as const;
type View = (typeof views)[number];

/**
 * How the banner looks at the top of the store's home (owner's design): two tabs, computer and
 * phone, each showing the picture inside a plain screen frame, in the store's shape (BannerCarousel):
 * the computer's is cut to 3:1, the phone's shows whole at 16:9. Shows the pictures in the form now, saved or not.
 */
export function BannerPreview({ desktop, mobile }: { desktop?: string; mobile?: string }) {
  const t = useTranslations("Banners.form.preview");
  const [view, setView] = useState<View>("desktop");
  const src = view === "desktop" ? desktop : mobile;

  return (
    <section className="grid gap-4 rounded-xl border border-line bg-card p-4 sm:p-5">
      <div className={groupHeadClass}>
        <GroupIcon icon={Eye} />
        <h2 className="min-w-0 flex-1 text-[0.9375rem]/6 font-semibold text-title">{t("title")}</h2>
        <div role="group" aria-label={t("title")} className="flex gap-1 rounded-lg bg-card p-1 ring-1 ring-line">
          {views.map((item) => {
            const Icon = item === "desktop" ? Monitor : Smartphone;
            const chosen = item === view;
            return (
              <button
                key={item}
                type="button"
                aria-pressed={chosen}
                onClick={() => setView(item)}
                className={cn(
                  "flex h-8 items-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors duration-200 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                  chosen ? "bg-sec-btn text-white" : "text-chip-ink hover:bg-card",
                )}
              >
                <Icon className="size-4" aria-hidden />
                {t(item)}
              </button>
            );
          })}
        </div>
      </div>

      {view === "desktop" ? (
        <div className="overflow-hidden rounded-lg border border-line bg-page">
          <div className="flex h-6 items-center gap-1.5 border-b border-line bg-card px-2.5" aria-hidden>
            <span className="size-2 rounded-full bg-line" />
            <span className="size-2 rounded-full bg-line" />
            <span className="size-2 rounded-full bg-line" />
          </div>
          <div className="space-y-2 p-2.5">
            <div className="h-3 rounded bg-card" aria-hidden />
            <Picture src={src} className="aspect-3/1" />
            <div className="grid grid-cols-4 gap-2" aria-hidden>
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className="h-10 rounded bg-card" />
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="mx-auto w-48 rounded-[1.75rem] border-[6px] border-navy bg-navy">
          <div className="overflow-hidden rounded-[1.25rem] bg-page">
            <div className="flex h-5 items-center justify-center bg-card" aria-hidden>
              <span className="h-1 w-10 rounded-full bg-line" />
            </div>
            <div className="space-y-2 p-2">
              <Picture src={src} className="aspect-video" whole />
              <div className="grid grid-cols-2 gap-2" aria-hidden>
                <span className="h-12 rounded bg-card" />
                <span className="h-12 rounded bg-card" />
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function Picture({ src, className, whole = false }: { src?: string; className: string; whole?: boolean }) {
  const t = useTranslations("Banners.form.preview");
  return (
    <div className={cn("flex w-full items-center justify-center overflow-hidden rounded-md bg-muted", className)}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className={cn("size-full", whole ? "object-contain" : "object-cover")} />
      ) : (
        <span className="flex flex-col items-center gap-1 px-2 text-center text-xs text-soft-foreground">
          <ImageIcon className="size-5 text-muted-foreground" aria-hidden />
          {t("empty")}
        </span>
      )}
    </div>
  );
}
