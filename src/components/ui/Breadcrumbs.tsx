import { ChevronLeft, ChevronRight } from "lucide-react";
import { Fragment } from "react";
import { Link } from "@/i18n/navigation";

/**
 * A breadcrumb trail ("Home › Mobiles › iPhone"): links in `primary`, the current page last, plain
 * and marked `aria-current`. The arrows point the reading direction.
 */
export function Breadcrumbs({ label, items }: { label: string; items: ReadonlyArray<{ label: string; href?: string }> }) {
  return (
    <nav aria-label={label}>
      <ol className="flex flex-wrap items-center gap-1 text-xs lg:text-sm">
        {items.map((item, i) => (
          <Fragment key={`${i}-${item.label}`}>
            {i > 0 ? (
              <li aria-hidden className="text-fg-muted">
                <ChevronLeft className="size-3.5 ltr:hidden" />
                <ChevronRight className="size-3.5 rtl:hidden" />
              </li>
            ) : null}
            <li>
              {item.href ? (
                <Link href={item.href} className="font-medium text-primary hover:text-primary-hover hover:underline">
                  {item.label}
                </Link>
              ) : (
                <span aria-current="page" className="text-fg-muted">
                  {item.label}
                </span>
              )}
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  );
}
