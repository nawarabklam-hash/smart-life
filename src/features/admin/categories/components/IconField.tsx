"use client";

import { createElement, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Package, Search, X } from "lucide-react";
import { Button } from "@/components/admin/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "@/components/admin/ui/dialog";
import { FieldError } from "@/components/admin/ui/field";
import { Input } from "@/components/admin/ui/input";
import { categoryIcon, categoryIcons, type CategoryIconKey } from "@/components/product/category-icons";
import { normalizeArabic } from "@/lib/arabic";
import { cn } from "@/lib/utils";
import { iconGroups, type IconGroup } from "../icon-groups";

/**
 * A main category's icon (owner, 2026-12-31: an icon from our list, never a picture): the one picked
 * with its name, and a dialog with every icon in groups and a search by name.
 */
export function IconField({ value, onChange, error }: { value: string; onChange: (value: string) => void; error?: string }) {
  const t = useTranslations("Categories.icon");
  const [open, setOpen] = useState(false);
  const picked = categoryIcon(value);

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-4">
        <span className={cn("grid size-16 shrink-0 place-items-center rounded-xl", picked ? "bg-brand-soft text-brand-ink" : "bg-muted text-muted-foreground")}>
          {createElement(picked ?? Package, { className: "size-8", strokeWidth: 1.5, "aria-hidden": true })}
        </span>
        <div className="min-w-0 flex-1 basis-40">
          <p className="text-[0.9375rem] font-semibold">{picked ? t(`name.${value as CategoryIconKey}`) : t("none")}</p>
          <p className="text-sm text-soft-foreground">{picked ? t("hint") : t("noneHint")}</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger render={<Button type="button" variant="outline" className="h-11 rounded-lg px-4" />}>
              {picked ? t("change") : t("choose")}
            </DialogTrigger>
            <IconDialog
              value={value}
              onPick={(key) => {
                onChange(key);
                setOpen(false);
              }}
            />
          </Dialog>
          {picked ? (
            <Button type="button" variant="ghost" className="h-11 rounded-lg px-3 text-soft-foreground" onClick={() => onChange("")}>
              {t("remove")}
            </Button>
          ) : null}
        </div>
      </div>
      {error ? <FieldError errors={[{ message: error }]} /> : null}
    </div>
  );
}

/** The list itself. It mounts with the dialog, so the search starts empty each time. */
function IconDialog({ value, onPick }: { value: string; onPick: (key: CategoryIconKey) => void }) {
  const t = useTranslations("Categories.icon");
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

  // By the name, other words for it, or the key in English; every word typed must be found. Without its
  // ending, so the singular finds the plural ("سماعة" finds "سماعات").
  const words = normalizeArabic(query.toLowerCase())
    .split(" ")
    .filter(Boolean)
    .map((word) => (word.length > 3 ? word.replace(/(ات|ه)$/, "") : word));
  const matches = (key: CategoryIconKey) => {
    const also = `also.${key}` as Parameters<typeof t>[0];
    const text = normalizeArabic(`${t(`name.${key}`)} ${t.has(also) ? t(also) : ""} ${key}`.toLowerCase());
    return words.every((word) => text.includes(word));
  };
  const groups = (Object.keys(iconGroups) as IconGroup[])
    .map((group) => ({ group, keys: iconGroups[group].filter(matches) }))
    .filter(({ keys }) => keys.length > 0);

  return (
    <DialogContent
      showCloseButton={false}
      // On a phone the search is not focused: the keyboard would cover the icons.
      initialFocus={(type) => (type === "touch" ? titleRef.current : searchRef.current)}
      className="flex h-[min(44rem,calc(100dvh-2rem))] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl"
    >
      <div className="grid gap-3 border-b border-line p-4">
        <div className="flex items-center justify-between gap-3">
          <DialogTitle ref={titleRef} tabIndex={-1} className="text-lg/7 font-semibold outline-none">
            {t("title")}
          </DialogTitle>
          <DialogClose render={<Button type="button" variant="ghost" size="icon" className="size-10" aria-label={t("close")} />}>
            <X className="size-5" aria-hidden />
          </DialogClose>
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4.5 text-muted-foreground" aria-hidden />
          <Input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            // Enter would submit the category's form behind the dialog.
            onKeyDown={(event) => event.key === "Enter" && event.preventDefault()}
            placeholder={t("search")}
            aria-label={t("searchLabel")}
            autoComplete="off"
            className="h-11 rounded-lg ps-10 text-base md:text-base"
          />
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
        {groups.length === 0 ? (
          <p role="status" className="py-12 text-center text-[0.9375rem] text-soft-foreground">
            {t("empty")}
          </p>
        ) : (
          <div className="grid gap-6">
            {groups.map(({ group, keys }) => (
              <section key={group} aria-label={t(`group.${group}`)}>
                <h3 className="mb-2 text-sm font-semibold text-soft-foreground">{t(`group.${group}`)}</h3>
                <ul className="grid grid-cols-3 gap-2 min-[25rem]:grid-cols-4 sm:grid-cols-6">
                  {keys.map((key) => (
                    <li key={key}>
                      <button
                        type="button"
                        aria-pressed={key === value}
                        onClick={() => onPick(key)}
                        className="flex size-full min-h-20 flex-col items-center gap-1.5 rounded-lg border border-line px-1 py-2.5 text-center text-xs/4 transition-colors hover:border-primary hover:bg-brand-soft focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none aria-pressed:border-primary aria-pressed:bg-brand-soft aria-pressed:font-semibold"
                      >
                        {createElement(categoryIcons[key], { className: "size-7 shrink-0 text-brand-ink", strokeWidth: 1.5, "aria-hidden": true })}
                        {t(`name.${key}`)}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </DialogContent>
  );
}
