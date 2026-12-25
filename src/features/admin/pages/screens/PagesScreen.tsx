import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ChevronLeft, ExternalLink, FileBadge, FileText, Phone, ShieldCheck, Store, TriangleAlert } from "lucide-react";
import { Badge } from "@/components/admin/Badge";
import { SectionHeader } from "@/components/admin/SectionHeader";
import { adminT } from "@/features/admin/i18n";
import { env } from "@/lib/env";
import { formatDateTime } from "@/lib/format";
import { pagesAccess } from "../load";
import { isEmptyHtml, pageHref, pageKeys, storePagePath, type AdminPage, type PageKey } from "../schemas";
import { getStoreContact, listPages } from "../services";

/** Each page's own icon (owner's design). */
const pageIcons: Record<PageKey, LucideIcon> = { about: Store, contact: Phone, warranty: ShieldCheck, terms: FileBadge };

/**
 * /admin/content/pages (SRS §6.11), owner's design: the four pages of the store footer. They are fixed:
 * none is added or deleted, each is only edited. "Ready" means it has its Arabic content (the contact
 * page: a phone or WhatsApp number, or its text); an empty page is marked and does not show in the
 * footer. Each row opens the editor; written pages also link to the page in the store.
 */
export async function PagesScreen() {
  const t = adminT("Pages");
  const { token, data, canContact } = await pagesAccess(listPages);
  const [pages, store] = await Promise.all([data, canContact ? getStoreContact(token) : null]);

  const isReady = (key: PageKey, page: AdminPage | undefined) =>
    !isEmptyHtml(page?.content_ar) || Boolean(page?.image_path) || (key === "contact" && Boolean(store?.phone || store?.whatsapp));
  const ready = pageKeys.filter((key) => isReady(key, pages.find((page) => page.key === key))).length;

  return (
    <div data-page="themed" className="animate-page-in mx-auto max-w-3xl space-y-5">
      <SectionHeader
        icon={FileText}
        title={t("title")}
        count={t("ready", { done: ready, total: pageKeys.length })}
        description={t("intro")}
      />

      {ready < pageKeys.length ? (
        <p role="status" className="flex items-start gap-2 rounded-xl bg-warning-soft px-4 py-3 text-sm/6 font-medium text-warning">
          <TriangleAlert className="mt-0.5 size-4.5 shrink-0" aria-hidden />
          {t("emptyWarning")}
        </p>
      ) : null}

      <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-card">
        {pageKeys.map((key) => {
          const page = pages.find((item) => item.key === key);
          const name = page?.title_ar || t(`default.${key}`);
          const filled = isReady(key, page);
          const Icon = pageIcons[key];
          return (
            <li key={key} className="relative flex min-h-18 items-center gap-3 px-4 py-3 hover:bg-row-hover">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-sec-tint text-sec-solid">
                <Icon className="size-4.5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                {/* The whole row opens the editor: the link's box covers it (the store link sits above). */}
                <Link
                  href={pageHref(key)}
                  className="block text-[0.9375rem] font-bold after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-3 focus-visible:after:ring-ring/50 focus-visible:after:ring-inset"
                >
                  {name}
                </Link>
                <span className="block text-sm text-soft-foreground">
                  {filled && page?.updated_at
                    ? page.updated_by?.name
                      ? t("updatedBy", { date: formatDateTime(page.updated_at), name: page.updated_by.name })
                      : t("updated", { date: formatDateTime(page.updated_at) })
                    : t(`notWrittenBy.${key}`)}
                </span>
                <span className="mt-1.5 flex flex-wrap gap-1.5">
                  {filled ? (
                    <>
                      {page?.is_visible === false ? (
                        <Badge tone="neutral" dot>
                          {t("hidden")}
                        </Badge>
                      ) : (
                        <Badge tone="success" dot>
                          {t("published")}
                        </Badge>
                      )}
                      {key !== "contact" && isEmptyHtml(page?.content_en) ? <Badge tone="warning">{t("englishMissing")}</Badge> : null}
                    </>
                  ) : (
                    <Badge tone="warning">{t("empty")}</Badge>
                  )}
                </span>
              </span>
              {filled && page?.is_visible !== false ? (
                <a
                  href={`${env.NEXT_PUBLIC_SITE_URL}${storePagePath(key)}`}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={t("openInStore", { name })}
                  className="relative z-10 flex size-9 shrink-0 items-center justify-center rounded-lg text-soft-foreground hover:bg-muted hover:text-sec-solid focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <ExternalLink className="size-4.5" aria-hidden />
                </a>
              ) : (
                <span className="shrink-0 text-sm font-semibold text-sec-btn">{t("writeIt")} ›</span>
              )}
              {filled ? <ChevronLeft className="size-4 shrink-0 text-muted-foreground" aria-hidden /> : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
