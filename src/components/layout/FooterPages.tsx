import { Link } from "@/i18n/navigation";
import type { PublicSettings } from "@/features/settings/services";
import { links } from "@/lib/links";
import { cn } from "@/lib/utils";

/** The visible static pages, in the server's order (REQ13). Nothing when there are none. */
export function FooterPages({
  pages,
  label,
  variant,
}: {
  pages: PublicSettings["pages"];
  label: string;
  variant: "row" | "list";
}) {
  if (pages.length === 0) return null;
  return (
    <nav aria-label={label}>
      <ul className={cn(variant === "row" ? "flex flex-wrap gap-x-5 gap-y-1" : "divide-y divide-border rounded-card border border-border")}>
        {pages.map((page) => (
          <li key={page.key}>
            <Link
              href={links.page(page.key)}
              className={cn(
                "focus-visible:outline-2 focus-visible:outline-primary",
                variant === "row"
                  ? "inline-flex min-h-11 items-center text-sm text-fg hover:text-primary hover:underline"
                  : "flex min-h-12 items-center px-4 text-base text-fg hover:bg-surface-muted",
              )}
            >
              {page.title}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
