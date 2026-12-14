"use client";

import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import { Search, X } from "lucide-react";
import { formInputClass } from "@/components/admin/FormParts";
import { Button } from "@/components/admin/ui/button";
import { Input } from "@/components/admin/ui/input";
import { cn } from "@/lib/utils";

/** One choice: its id, its name, and (a sub-category) its parent's name. */
export type RefOption = { id: number; name: string; parent?: string };

/**
 * Picks the category or brand a banner links to, with a search box (owner's design): the list is
 * already loaded, so typing filters it at once. The chosen one shows with "change", like the product
 * picker. Hands the id (as text) to the form.
 */
export function RefPicker({
  id,
  options,
  value,
  onChange,
  invalid,
  placeholder,
}: {
  id: string;
  options: RefOption[];
  /** The id as text, "" for none. */
  value: string;
  onChange: (id: string) => void;
  invalid?: boolean;
  placeholder: string;
}) {
  const t = useTranslations("Banners.form");
  const listId = useId();
  const [q, setQ] = useState("");

  if (value) {
    const chosen = options.find((option) => String(option.id) === value);
    return (
      <div className="flex min-h-11 items-center gap-2 rounded-lg px-3 py-1.5 ring-1 ring-line">
        <span className="min-w-0 flex-1 truncate font-medium">
          {chosen ? (chosen.parent ? `${chosen.parent} › ${chosen.name}` : chosen.name) : t("refMissing", { id: value })}
        </span>
        <Button type="button" variant="outline" className="h-9 gap-1 rounded-lg px-3" onClick={() => onChange("")}>
          <X className="size-4" aria-hidden />
          {t("productChange")}
        </Button>
      </div>
    );
  }

  const needle = q.trim().toLowerCase();
  const results = needle
    ? options.filter((option) => option.name.toLowerCase().includes(needle) || option.parent?.toLowerCase().includes(needle))
    : options;

  return (
    <div className="grid gap-2">
      <div className="relative">
        <Search className="pointer-events-none absolute start-3 top-1/2 size-4.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input
          id={id}
          type="search"
          value={q}
          onChange={(event) => setQ(event.target.value)}
          placeholder={placeholder}
          autoComplete="off"
          enterKeyHint="search"
          aria-invalid={invalid}
          aria-controls={listId}
          className={cn(formInputClass, "ps-10")}
          // Enter in the search box must not submit the banner form.
          onKeyDown={(event) => {
            if (event.key === "Enter") event.preventDefault();
          }}
        />
      </div>
      <div id={listId} aria-live="polite">
        {results.length === 0 ? (
          <p className="rounded-lg bg-muted px-3 py-3 text-sm text-soft-foreground">{t("refNone")}</p>
        ) : (
          <ul className="max-h-64 divide-y overflow-y-auto rounded-lg ring-1 ring-line">
            {results.map((option) => (
              <li key={option.id}>
                <button
                  type="button"
                  onClick={() => {
                    setQ("");
                    onChange(String(option.id));
                  }}
                  className="flex min-h-11 w-full items-center gap-2 px-3 py-2 text-start hover:bg-sec-tint focus-visible:bg-sec-tint focus-visible:outline-none"
                >
                  {option.parent ? <span className="text-sm text-soft-foreground">{option.parent} ›</span> : null}
                  <span className="min-w-0 flex-1 truncate font-medium">{option.name}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
