"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Search } from "lucide-react";
import { Input } from "@/components/admin/ui/input";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { tradersHref, type TradersQuery } from "../schemas";

/**
 * Search inside the current tab. It runs once typing pauses (300ms, owner's design, no button), and
 * Enter runs it at once. Still a GET form that keeps the tab, so it works before the JS loads.
 */
export function TradersSearch({ query }: { query: TradersQuery }) {
  const t = useTranslations("Traders");
  const router = useRouter();
  const [text, setText] = useState(query.q ?? "");
  const q = useDebouncedValue(text.trim(), 300);
  const first = useRef(true);

  const go = (value: string) => router.push(tradersHref({ status: query.status, q: value || undefined, page: 1 }));

  // Not on the first render, which already shows the URL's search.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (q !== (query.q ?? "")) router.push(tradersHref({ status: query.status, q: q || undefined, page: 1 }));
  }, [q, query, router]);

  return (
    <form
      action="/admin/traders"
      onSubmit={(event) => {
        event.preventDefault();
        go(text.trim());
      }}
    >
      <input type="hidden" name="status" value={query.status} />
      <label className="relative block">
        <span className="sr-only">{t("searchLabel")}</span>
        <Search className="pointer-events-none absolute start-3 top-1/2 size-4.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input
          type="search"
          name="q"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={t("searchPlaceholder")}
          enterKeyHint="search"
          className="h-10 rounded-lg bg-card ps-10"
        />
      </label>
    </form>
  );
}
