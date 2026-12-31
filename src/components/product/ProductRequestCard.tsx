import { PackageSearch } from "lucide-react";
import { useTranslations } from "next-intl";
import { card } from "@/components/ui/card-styles";
import { buttonStyles } from "@/components/ui/button-styles";
import { Link } from "@/i18n/navigation";
import { links } from "@/lib/links";

/**
 * "Did not find the product? Ask us for it" (owner, 2026-12-30): at the end of the home page and on a
 * search with no results (`q`: the words searched for, already written in the form). A guest signs in
 * first and comes back to the form.
 */
export function ProductRequestCard({ q }: { q?: string }) {
  const t = useTranslations("ProductRequestCard");
  return (
    <div className={`${card} flex w-full flex-col items-center gap-3 p-5 text-center sm:flex-row sm:gap-4 sm:text-start lg:p-6 dark:bg-surface-card`}>
      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-soft text-primary-on-soft">
        <PackageSearch className="size-6" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="text-base font-bold">{t("title")}</h2>
        <p className="mt-1 text-sm/6 text-fg-muted">{t("text")}</p>
      </div>
      <Link href={links.accountProductRequest(q)} className={buttonStyles({ className: "w-full sm:w-auto" })}>
        {t("action")}
      </Link>
    </div>
  );
}
