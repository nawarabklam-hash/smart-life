import { Package } from "lucide-react";
import { createElement } from "react";
import { ApiImage } from "@/components/ui/ApiImage";
import type { CategorySummary } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { categoryIcon } from "./category-icons";

/** TEMPORARY: `icon` is BACKEND_REQUESTS.md, item 1, until openapi.yaml has it. */
export type CategoryWithIcon = CategorySummary & { icon?: string | null };

const sizes = { sm: "size-7", lg: "size-7 lg:size-8" } as const;

/**
 * A category's icon alone, with nothing behind it (owner, 2026-12-31), in the header's row and on
 * the categories page: the icon picked in the panel, else the category's picture, else a plain box.
 */
export function CategoryMark({ category, size, className }: { category: CategoryWithIcon; size: keyof typeof sizes; className?: string }) {
  const icon = categoryIcon(category.icon);
  const look = cn("shrink-0 text-primary-on-soft", sizes[size], className);
  if (!icon && category.image) return <ApiImage image={category.image} alt="" sizes="32px" className={cn(look, "rounded-lg object-contain")} />;
  return createElement(icon ?? Package, { className: look, strokeWidth: 1.5, "aria-hidden": true });
}
