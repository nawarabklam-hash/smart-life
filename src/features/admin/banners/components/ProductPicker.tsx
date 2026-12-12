"use client";

import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import { LoaderCircle, Search, X } from "lucide-react";
import { Thumb } from "@/components/admin/Thumb";
import { Button } from "@/components/admin/ui/button";
import { Input } from "@/components/admin/ui/input";
import { formInputClass } from "@/components/admin/FormParts";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { cn } from "@/lib/utils";
import { useProductSearch } from "../hooks";

/**
 * Picks the product a banner links to: the chosen one shows with "change"; otherwise a search box
 * (name, model or barcode) lists up to 8 products to choose from. Hands the product id to the form.
 */
export function ProductPicker({
  id,
  value,
  initialName,
  onChange,
  invalid,
}: {
  id: string;
  /** The product id as text, "" for none. */
  value: string;
  /** The saved product's name, when the banner already links to one. */
  initialName?: string | null;
  onChange: (id: string) => void;
  invalid?: boolean;
}) {
  const t = useTranslations("Banners.form");
  const listId = useId();
  const [names, setNames] = useState<Record<string, string>>(() => (value && initialName ? { [value]: initialName } : {}));
  const [q, setQ] = useState("");
  const query = useDebouncedValue(q.trim());
  const search = useProductSearch(query);

  if (value) {
    return (
      <div className="flex min-h-11 items-center gap-2 rounded-lg px-3 py-1.5 ring-1 ring-foreground/10">
        <span className="min-w-0 flex-1 truncate font-medium">{names[value] ?? t("productMissing", { id: value })}</span>
        <Button type="button" variant="outline" className="h-9 gap-1 rounded-lg px-3" onClick={() => onChange("")}>
          <X className="size-4" aria-hidden />
          {t("productChange")}
        </Button>
      </div>
    );
  }

  const results = search.data ?? [];
  return (
    <div className="grid gap-2">
      <div className="relative">
        <Search className="pointer-events-none absolute start-3 top-1/2 size-4.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input
          id={id}
          type="search"
          value={q}
          onChange={(event) => setQ(event.target.value)}
          placeholder={t("productSearch")}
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
        {search.isFetching ? (
          <LoaderCircle className="absolute end-3 top-1/2 size-4.5 -translate-y-1/2 animate-spin text-muted-foreground" aria-hidden />
        ) : null}
      </div>
      <div id={listId} aria-live="polite">
        {query && !search.isFetching && search.isSuccess && results.length === 0 ? (
          <p className="rounded-lg bg-muted px-3 py-3 text-sm text-soft-foreground">{t("productNone")}</p>
        ) : null}
        {search.isError ? <p className="rounded-lg bg-destructive/10 px-3 py-3 text-sm text-destructive">{t("productError")}</p> : null}
        {results.length > 0 ? (
          <ul className="divide-y overflow-hidden rounded-lg ring-1 ring-foreground/10">
            {results.map((product) => (
              <li key={product.id}>
                <button
                  type="button"
                  onClick={() => {
                    setNames((current) => ({ ...current, [String(product.id)]: product.name_ar }));
                    setQ("");
                    onChange(String(product.id));
                  }}
                  className="flex w-full items-center gap-3 px-3 py-2 text-start hover:bg-primary/5 focus-visible:bg-primary/5 focus-visible:outline-none"
                >
                  <Thumb src={product.image?.sm} className="size-10" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{product.name_ar}</span>
                    <span className="block truncate text-xs text-soft-foreground">{product.category.name_ar}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}
