import Link from "next/link";
import { ChevronLeft, FileText } from "lucide-react";
import { adminT } from "@/features/admin/i18n";
import { formatDateTime } from "@/lib/format";
import { pagesToken } from "../load";
import { pageHref, pageKeys } from "../schemas";
import { listPages } from "../services";

/**
 * /admin/content/pages (SRS §6.11): the four static pages of the store footer. They are fixed: none
 * is added or deleted, each is only edited. An empty one is marked, so it is filled before launch.
 */
export async function PagesScreen() {
  const t = adminT("Pages");
  const token = await pagesToken();
  const pages = await listPages(token);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl/8 font-semibold">{t("title")}</h1>
        <p className="text-sm text-soft-foreground">{t("intro")}</p>
      </header>

      <ul className="divide-y overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
        {pageKeys.map((key) => {
          const page = pages.find((item) => item.key === key);
          const empty = !page?.content_ar;
          return (
            <li key={key}>
              <Link
                href={pageHref(key)}
                className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-primary/5 focus-visible:bg-primary/5 focus-visible:outline-none"
              >
                <FileText className="size-5 shrink-0 text-primary" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{page?.title_ar || t(`default.${key}`)}</span>
                  <span className="block text-sm text-soft-foreground">
                    {page?.updated_at && !empty ? t("updated", { date: formatDateTime(page.updated_at) }) : t("notWritten")}
                  </span>
                </span>
                {empty ? (
                  <span className="inline-flex h-6 shrink-0 items-center rounded-full bg-warning-soft px-2.5 text-xs/none font-semibold text-warning">
                    {t("empty")}
                  </span>
                ) : null}
                <ChevronLeft className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
