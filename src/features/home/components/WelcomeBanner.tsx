import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { links } from "@/lib/links";

/**
 * The welcome banner (owner's decision, 2026-12-22): shown in the banners' place only when /home
 * returns no banners, never next to the panel's own. The same shape as a banner (16:9 on phones,
 * 3:1 on desktop, rounded), with no dots or arrows; it opens the "Mobiles" category.
 * The pictures are our own files in public/banners; the browser loads only the one its screen
 * needs, at once (it is the page's largest paint).
 */
const CATEGORY_SLUG = "mobiles";

export async function WelcomeBanner() {
  const t = await getTranslations("Home");
  return (
    <section aria-label={t("banners")} className="max-lg:px-4">
      <Link href={links.category(CATEGORY_SLUG)} className="block rounded-gallery focus-visible:outline-2 focus-visible:outline-primary lg:rounded-banner">
        {/* A <picture> (two files by screen width) is not something next/image covers. */}
        <picture>
          <source media="(min-width: 64rem)" srcSet="/banners/welcome-desktop.webp" width={1920} height={640} />
          <img
            src="/banners/welcome-mobile.webp"
            width={1080}
            height={608}
            alt={t("welcomeAlt")}
            loading="eager"
            fetchPriority="high"
            decoding="async"
            className="aspect-video w-full rounded-gallery bg-surface-muted object-cover lg:aspect-3/1 lg:rounded-banner"
          />
        </picture>
      </Link>
    </section>
  );
}
