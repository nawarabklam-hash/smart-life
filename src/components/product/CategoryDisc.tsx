import { Package } from "lucide-react";
import { createElement } from "react";
import { ApiImage } from "@/components/ui/ApiImage";
import type { CategorySummary } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { categoryIcon } from "./category-icons";

/** TEMPORARY: `icon` is BACKEND_REQUESTS.md, item 1, until openapi.yaml has it. */
export type CategoryWithIcon = CategorySummary & { icon?: string | null };

const sizes = {
  sm: { disc: "size-11", icon: "size-5.5" },
  lg: { disc: "size-13 lg:size-17", icon: "size-6.5 lg:size-8" },
} as const;

/**
 * A category as a light blue circle (owner, 2026-12-31), on the home's tiles and the categories page:
 * the icon picked in the panel, else the category's picture, else a plain box.
 */
export function CategoryDisc({ category, size, className }: { category: CategoryWithIcon; size: keyof typeof sizes; className?: string }) {
  const icon = categoryIcon(category.icon) ?? (category.image ? null : Package);
  return (
    <span className={cn("grid shrink-0 place-items-center overflow-hidden rounded-full bg-brand-soft text-primary-on-soft", sizes[size].disc, className)}>
      {icon ? (
        createElement(icon, { className: sizes[size].icon, strokeWidth: 1.75, "aria-hidden": true })
      ) : category.image ? (
        <ApiImage image={category.image} alt="" sizes="68px" className="size-full object-cover" />
      ) : null}
    </span>
  );
}
