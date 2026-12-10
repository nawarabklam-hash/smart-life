import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { buttonVariants } from "@/components/admin/ui/button";
import { adminT } from "@/features/admin/i18n";
import type { PaginationMeta } from "@/lib/api/types";
import { cn } from "@/lib/utils";

/**
 * Previous / next with "page X of Y" for any admin list. `href` builds the link of a page and keeps
 * every filter (the URL is the state), so a page can be reloaded or shared. In RTL "previous"
 * sits on the right, with an arrow pointing right. Server component.
 */
export function ListPagination({ meta, href }: { meta: PaginationMeta; href: (page: number) => string }) {
  const t = adminT("List");
  const pages = Math.max(1, Math.ceil(meta.total / meta.per_page));
  if (pages <= 1 && meta.page <= 1) return null;

  const page = meta.page;
  // A page past the end (an old link) gets "previous" back to the last real page.
  const previous = Math.min(page - 1, pages);
  const link = cn(buttonVariants({ variant: "outline" }), "h-10 gap-1 rounded-lg px-3");

  return (
    <nav aria-label={t("pagination")} className="flex items-center justify-between gap-3">
      {page > 1 ? (
        <Link href={href(previous)} className={link}>
          <ChevronRight className="size-4" aria-hidden />
          {t("previous")}
        </Link>
      ) : (
        <span />
      )}
      <p className="text-sm text-soft-foreground">{t("pageOf", { page, pages })}</p>
      {page < pages ? (
        <Link href={href(page + 1)} className={link}>
          {t("next")}
          <ChevronLeft className="size-4" aria-hidden />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
