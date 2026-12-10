import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { buttonVariants } from "@/components/admin/ui/button";
import { adminT } from "@/features/admin/i18n";
import type { PaginationMeta } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { ordersHref, type OrdersQuery } from "../schemas";

/**
 * Previous / next with "page X of Y". Links keep every filter (the URL is the state), so a page
 * can be reloaded or shared. In RTL "previous" sits on the right, with an arrow pointing right.
 */
export function OrdersPagination({ query, meta }: { query: OrdersQuery; meta: PaginationMeta }) {
  const t = adminT("Orders");
  const pages = Math.max(1, Math.ceil(meta.total / meta.per_page));
  if (pages <= 1 && meta.page <= 1) return null;

  const page = meta.page;
  // A page past the end (an old link) gets "previous" back to the last real page.
  const previous = Math.min(page - 1, pages);
  const link = "h-10 gap-1 rounded-lg px-3";

  return (
    <nav aria-label={t("pagination")} className="flex items-center justify-between gap-3">
      {page > 1 ? (
        <Link href={ordersHref({ ...query, page: previous })} className={cn(buttonVariants({ variant: "outline" }), link)}>
          <ChevronRight className="size-4" aria-hidden />
          {t("previous")}
        </Link>
      ) : (
        <span />
      )}
      <p className="text-sm text-soft-foreground">{t("pageOf", { page, pages })}</p>
      {page < pages ? (
        <Link href={ordersHref({ ...query, page: page + 1 })} className={cn(buttonVariants({ variant: "outline" }), link)}>
          {t("next")}
          <ChevronLeft className="size-4" aria-hidden />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
