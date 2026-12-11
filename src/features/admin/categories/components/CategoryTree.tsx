"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ChevronLeft, EyeOff, Plus } from "lucide-react";
import { SortableList } from "@/components/admin/SortableList";
import { ApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import { useSortCategories } from "../hooks";
import type { AdminCategory } from "../schemas";

/**
 * The two-level category tree (SRS §6.6), each with its product count. Dragging the handle reorders
 * one level: the top level, or the children of one parent; a category never changes level by drag
 * (that is the parent field in its form). The handle works with mouse, touch and keyboard.
 * The new order shows at once and is saved; if saving fails, the old order comes back.
 */
export function CategoryTree({ tree }: { tree: AdminCategory[] }) {
  const t = useTranslations("Categories");
  const router = useRouter();
  const sort = useSortCategories();
  const [error, setError] = useState<string | undefined>();

  // A local copy, so a drop shows at once; it follows the server's tree again after a refresh.
  const [items, setItems] = useState(tree);
  const [source, setSource] = useState(tree);
  if (source !== tree) {
    setSource(tree);
    setItems(tree);
  }

  function reorder(parentId: number | null, ids: number[]) {
    const before = items;
    const byId = (list: AdminCategory[]) => ids.map((id) => list.find((c) => c.id === id)).filter((c) => c !== undefined);
    setItems(
      parentId === null
        ? byId(items)
        : items.map((top) => (top.id === parentId ? { ...top, children: byId(top.children ?? []) } : top)),
    );
    setError(undefined);
    sort.mutate(ids, {
      onError: (failure) => {
        setItems(before);
        const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
        setError(apiError.message || t("sortError"));
        if (apiError.status === 401) router.refresh();
      },
    });
  }

  return (
    <div className="space-y-3">
      {error ? (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm/6 text-destructive">
          {error}
        </p>
      ) : null}
      <SortableList
        items={items}
        onReorder={(ids) => reorder(null, ids)}
        className="space-y-3"
        itemClassName="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10"
        renderItem={(top, handle) => (
          <>
            <div className="flex items-stretch">
              {handle}
              <Row category={top} />
            </div>
            {top.children?.length ? (
              <SortableList
                items={top.children}
                onReorder={(ids) => reorder(top.id, ids)}
                className="border-t bg-muted/40 py-1 ps-6"
                itemClassName="flex items-stretch"
                renderItem={(child, childHandle) => (
                  <>
                    {childHandle}
                    <Row category={child} child />
                  </>
                )}
              />
            ) : null}
            <div className="border-t px-3 py-1.5">
              <Link
                href={`/admin/categories/new?parent=${top.id}`}
                className="inline-flex h-9 items-center gap-1 rounded-md px-2 text-sm font-medium text-primary hover:bg-primary/5"
              >
                <Plus className="size-4" aria-hidden />
                {t("addChild")}
              </Link>
            </div>
          </>
        )}
      />
    </div>
  );
}

/** A category's line: names, hidden badge, product count; the whole line opens its page. */
function Row({ category, child = false }: { category: AdminCategory; child?: boolean }) {
  const t = useTranslations("Categories");

  return (
    <Link
      href={`/admin/categories/${category.id}`}
      className="flex min-h-12 min-w-0 flex-1 items-center gap-3 py-2.5 pe-3 hover:bg-primary/5 focus-visible:bg-primary/5 focus-visible:outline-none"
    >
      <span className="min-w-0 flex-1">
        <span className={cn("block truncate", child ? "text-[0.9375rem]" : "text-base font-semibold")}>{category.name_ar}</span>
        {category.name_en ? (
          <span className="block truncate text-sm text-soft-foreground">
            <bdi dir="ltr">{category.name_en}</bdi>
          </span>
        ) : null}
      </span>
      {category.is_visible === false ? (
        <span className="inline-flex h-6 shrink-0 items-center gap-1 rounded-full bg-muted px-2 text-xs font-semibold text-soft-foreground">
          <EyeOff className="size-3.5" aria-hidden />
          {t("hidden")}
        </span>
      ) : null}
      <span className="shrink-0 text-sm text-soft-foreground">{t("products", { count: category.products_count ?? 0 })}</span>
      <ChevronLeft className="size-4 shrink-0 text-muted-foreground" aria-hidden />
    </Link>
  );
}
