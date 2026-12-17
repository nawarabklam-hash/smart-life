import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ApiImage } from "@/components/ui/ApiImage";
import type { AppLocale } from "@/i18n/routing";
import { formatStoreDate } from "@/lib/format";
import type { PageKey } from "../keys";
import { getStaticPage } from "../services";

/**
 * A static page: title, last update (when the owner shows it), the about picture, and the HTML
 * written in the admin editor. The backend sanitizes that HTML before it is saved (HtmlSanitizer).
 */
export async function StaticPageScreen({ pageKey, locale }: { pageKey: PageKey; locale: AppLocale }) {
  const [page, t] = await Promise.all([getStaticPage(pageKey, locale), getTranslations("StaticPage")]);
  if (!page) notFound();

  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-8 lg:py-12">
      <h1 className="text-2xl font-bold lg:text-3xl">{page.title}</h1>
      {page.updated_at ? (
        <p className="mt-2 text-sm text-fg-muted">{t("updated", { date: formatStoreDate(page.updated_at, locale) })}</p>
      ) : null}
      {page.image ? (
        <ApiImage
          image={page.image}
          alt=""
          sizes="(min-width: 768px) 768px, 100vw"
          priority
          className="mt-6 aspect-video w-full rounded-card object-cover"
        />
      ) : null}
      <div className="rich-text mt-6" dangerouslySetInnerHTML={{ __html: page.content_html }} />
    </article>
  );
}
