import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { buttonStyles } from "@/components/ui/button-styles";
import { Logo } from "@/components/ui/Logo";
import { Link } from "@/i18n/navigation";
import { links } from "@/lib/links";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Errors");
  // Next.js adds noindex to every 404 response.
  return { title: t("notFoundTitle") };
}

/** Store 404 (owner's store-shell spec): inside the normal header and footer, so the customer is never stuck. */
export default async function NotFound() {
  const t = await getTranslations("Errors");
  return (
    <section className="mx-auto flex max-w-xl flex-col items-center px-4 py-16 text-center lg:py-24">
      <div className="relative grid place-items-center">
        <Logo withText={false} title="" className="absolute h-40 opacity-10" />
        <p className="relative text-7xl font-bold text-primary lg:text-8xl" dir="ltr" aria-hidden>
          404
        </p>
      </div>
      <h1 className="mt-8 text-2xl font-bold">{t("notFoundTitle")}</h1>
      <p className="mt-3 text-fg-muted">{t("notFoundText")}</p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link href={links.home()} className={buttonStyles()}>
          {t("backHome")}
        </Link>
        <Link href={links.page("contact")} className={buttonStyles({ variant: "ghost" })}>
          {t("contactUs")}
        </Link>
      </div>
    </section>
  );
}
