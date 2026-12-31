import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ApiImage } from "@/components/ui/ApiImage";
import { card } from "@/components/ui/card-styles";
import { getPublicSettings } from "@/features/settings/services";
import type { AppLocale } from "@/i18n/routing";
import { formatStoreDate } from "@/lib/format";
import { ContactDetails } from "../components/ContactDetails";
import type { PageKey } from "../keys";
import { getStaticPage } from "../services";

/**
 * A static page: title, last update (when the owner shows it), the about picture, and the HTML
 * written in the admin editor. The contact page also shows the store's contact details, and may have
 * no text at all (the panel switches it on as soon as it has a number). The backend sanitizes that HTML before it is saved (HtmlSanitizer).
 */
export async function StaticPageScreen({ pageKey, locale }: { pageKey: PageKey; locale: AppLocale }) {
  const [page, t] = await Promise.all([getStaticPage(pageKey, locale), getTranslations("StaticPage")]);
  if (!page) notFound();
  const store = pageKey === "contact" ? (await getPublicSettings(locale)).store : null;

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
          className="mt-6 aspect-video w-full rounded-gallery object-cover shadow-card dark:shadow-none"
        />
      ) : null}
      {store ? <ContactDetails store={store} /> : null}
      {page.content_html ? <div className={`${card} rich-text mt-6 p-5 lg:p-8 [&>:first-child]:mt-0`} dangerouslySetInnerHTML={{ __html: page.content_html }} /> : null}
    </article>
  );
}
