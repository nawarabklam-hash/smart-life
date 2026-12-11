"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Search } from "lucide-react";
import { Button } from "@/components/admin/ui/button";
import { Input } from "@/components/admin/ui/input";
import { tradersHref, type TradersQuery } from "../schemas";

/**
 * Search inside the current tab. A plain GET form that keeps the tab, so it works before the JS
 * loads. With JS, submitting builds a clean URL and goes back to page 1.
 */
export function TradersSearch({ query }: { query: TradersQuery }) {
  const t = useTranslations("Traders");
  const router = useRouter();

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = new FormData(event.currentTarget).get("q");
    router.push(tradersHref({ status: query.status, q: typeof q === "string" ? q.trim() : undefined, page: 1 }));
  }

  return (
    <form action="/admin/traders" onSubmit={onSubmit} className="flex gap-2">
      {query.status !== "pending" ? <input type="hidden" name="status" value={query.status} /> : null}
      <label className="relative min-w-0 flex-1">
        <span className="sr-only">{t("searchLabel")}</span>
        <Search className="pointer-events-none absolute start-3 top-1/2 size-4.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input
          type="search"
          name="q"
          defaultValue={query.q}
          placeholder={t("searchPlaceholder")}
          enterKeyHint="search"
          className="h-10 rounded-lg bg-background ps-10"
        />
      </label>
      <Button type="submit" className="h-10 rounded-lg px-4">
        {t("apply")}
      </Button>
    </form>
  );
}
