"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Search } from "lucide-react";
import { Input } from "@/components/admin/ui/input";
import { useSearchBox } from "@/hooks/use-search-box";
import { requestsHref, type RequestsQuery } from "../schemas";

/**
 * Search inside the current tab. It runs once typing pauses (300ms, owner's design, no button), and
 * Enter runs it at once. Still a GET form that keeps the tab, so it works before the JS loads.
 */
export function RequestsSearch({ query }: { query: RequestsQuery }) {
  const t = useTranslations("ProductRequests");
  const router = useRouter();
  const search = useSearchBox({
    value: query.q ?? "",
    onSearch: (q) => router.push(requestsHref({ status: query.status, q: q || undefined, page: 1 })),
  });

  return (
    <form
      action="/admin/product-requests"
      onSubmit={(event) => {
        event.preventDefault();
        search.submit();
      }}
    >
      <input type="hidden" name="status" value={query.status} />
      <label className="relative block">
        <span className="sr-only">{t("searchLabel")}</span>
        <Search className="pointer-events-none absolute start-3 top-1/2 size-4.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input
          type="search"
          name="q"
          value={search.text}
          onChange={(event) => search.setText(event.target.value)}
          placeholder={t("searchPlaceholder")}
          enterKeyHint="search"
          className="h-10 rounded-lg bg-card ps-10"
        />
      </label>
    </form>
  );
}
