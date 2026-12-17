import type { Metadata } from "next";
import type { AppLocale } from "@/i18n/routing";
import { links } from "@/lib/links";
import { storeAlternates } from "@/lib/seo";
import type { PageKey } from "./keys";
import { getStaticPage } from "./services";

/** Title, description, canonical and language links of a static page (SRS §7.3). */
export async function generatePageMetadata(key: PageKey, locale: AppLocale): Promise<Metadata> {
  const page = await getStaticPage(key, locale);
  if (!page) return {};
  return {
    title: page.seo.title || page.title,
    description: page.seo.description || undefined,
    alternates: storeAlternates(locale, links.page(key)),
  };
}
