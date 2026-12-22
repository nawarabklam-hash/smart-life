import { Link } from "@/i18n/navigation";
import type { PublicSettings } from "@/features/settings/services";
import { links } from "@/lib/links";
import { cn } from "@/lib/utils";

/**
 * The visible static pages, in the server's order (REQ13), after an optional `lead` link (the footer's
 * "All categories", owner 2026-12-22). Nothing when there is no link at all.
 */
export function FooterPages({
  pages,
  label,
  variant,
  lead,
}: {
  pages: PublicSettings["pages"];
  label: string;
  variant: "row" | "list";
  lead?: { href: string; label: string };
}) {
  const items = [...(lead ? [{ key: "lead", href: lead.href, title: lead.label }] : []), ...pages.map((page) => ({ key: page.key, href: links.page(page.key), title: page.title }))];
  if (items.length === 0) return null;
  return (
    <nav aria-label={label}>
      <ul className={cn(variant === "row" ? "flex flex-wrap gap-x-5 gap-y-1" : "divide-y divide-border rounded-card border border-border")}>
        {items.map((item) => (
          <li key={item.key}>
            <Link
              href={item.href}
              className={cn(
                "focus-visible:outline-2 focus-visible:outline-primary",
                variant === "row"
                  ? "inline-flex min-h-11 items-center text-sm text-fg hover:text-primary hover:underline"
                  : "flex min-h-12 items-center px-4 text-base text-fg hover:bg-surface-muted",
              )}
            >
              {item.title}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
