import { ChevronLeft, ChevronRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Fragment } from "react";
import { Link } from "@/i18n/navigation";
import type { ProductDetail } from "@/lib/api/types";
import { links } from "@/lib/links";

/** "Parent category › Category" above the product (owner's product spec), blue links, 11px on phones. */
export async function Breadcrumb({ category }: { category: ProductDetail["category"] }) {
  const t = await getTranslations("Product");
  const trail = [category.parent, category].filter((each) => each != null);

  return (
    // Desktop: 8px here + the category row's 8px = 16px above, 16px below (owner's decision).
    <nav aria-label={t("breadcrumb")} className="mx-auto w-full max-w-7xl px-4 py-3 lg:px-6 lg:pt-2 lg:pb-4">
      <ol className="flex flex-wrap items-center gap-1 text-[11px] lg:text-sm">
        {trail.map((each, i) => (
          <Fragment key={each.id}>
            {i > 0 ? (
              <li aria-hidden className="text-fg-muted">
                <ChevronLeft className="size-3.5 ltr:hidden" />
                <ChevronRight className="size-3.5 rtl:hidden" />
              </li>
            ) : null}
            <li>
              <Link href={links.category(each.slug)} className="font-medium text-primary hover:text-primary-hover hover:underline">
                {each.name}
              </Link>
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  );
}
