"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ChevronDown, Ellipsis, Eye, EyeOff, FolderTree, LoaderCircle, Pencil, Plus } from "lucide-react";
import { SortableList } from "@/components/admin/SortableList";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/admin/ui/popover";
import { ApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import { setFolded, useFolded } from "../collapsed";
import { useSaveCategory, useSortCategories } from "../hooks";
import type { AdminCategory } from "../schemas";

const chip = "inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2 text-xs font-semibold whitespace-nowrap";

/**
 * The two-level category tree (SRS §6.6), owner's design. Dragging the handle reorders one level: the
 * top level, or the children of one parent; a category never changes level by drag (that is the
 * parent field in its form). A parent folds its children (remembered in this browser). Each line:
 * picture, names (or "English name missing"), hidden and wholesale badges, its products as a link
 * to the products list, and a "⋯" menu (edit, show / hide).
 */
export function CategoryTree({ tree }: { tree: AdminCategory[] }) {
  const t = useTranslations("Categories");
  const router = useRouter();
  const sort = useSortCategories();
  const folded = useFolded();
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
        renderItem={(top, handle) => {
          const children = top.children ?? [];
          const isFolded = children.length > 0 && folded.includes(top.id);
          return (
            <>
              <div className="flex items-stretch">
                {handle}
                <Row category={top} folded={isFolded} childCount={children.length} />
              </div>
              {children.length && !isFolded ? (
                <SortableList
                  items={children}
                  onReorder={(ids) => reorder(top.id, ids)}
                  className="border-t bg-row-hover py-1 ps-6"
                  itemClassName="flex items-stretch"
                  renderItem={(child, childHandle) => (
                    <>
                      {childHandle}
                      <Row category={child} />
                    </>
                  )}
                />
              ) : null}
            </>
          );
        }}
      />
    </div>
  );
}

/**
 * One category's line. The name is the link to its page and covers the whole line (an `after`
 * layer); the products count, "add child", fold and menu sit above that layer as their own controls.
 */
function Row({ category, folded = false, childCount }: { category: AdminCategory; folded?: boolean; childCount?: number }) {
  const t = useTranslations("Categories");
  const top = childCount !== undefined;
  const name = category.name_ar ?? "";
  const englishMissing = !category.name_en?.trim() || category.name_en.trim() === name.trim();
  const count = category.products_count ?? 0;

  return (
    <div className="relative flex min-h-11 min-w-0 flex-1 items-center gap-3 py-2 pe-2 transition-colors duration-200 hover:bg-row-hover">
      <CategoryThumb src={category.image?.sm} />

      {/* Phone: badges and count under the names. Wider: one line. */}
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
        <span className="min-w-0 sm:flex-1">
          <Link
            href={`/admin/categories/${category.id}`}
            className={cn(
              "block truncate after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-3 focus-visible:after:ring-ring/50 focus-visible:after:ring-inset",
              top ? "text-base font-semibold" : "text-[0.9375rem]",
            )}
          >
            {category.name_ar}
          </Link>
          {englishMissing ? (
            <span className={cn(chip, "mt-0.5 h-5 bg-warning-soft px-1.5 text-warning")}>{t("englishMissing")}</span>
          ) : (
            <span className="block truncate text-[0.8125rem] text-soft-foreground">
              <bdi dir="ltr">{category.name_en}</bdi>
            </span>
          )}
        </span>

        <span className="flex flex-wrap items-center gap-2">
          {category.is_visible === false ? (
            <span className={cn(chip, "bg-muted text-soft-foreground")}>
              <EyeOff className="size-3.5" aria-hidden />
              {t("hidden")}
            </span>
          ) : null}
          {category.wholesale_min_qty ? (
            <span className={cn(chip, "bg-brand-soft text-brand-ink")}>{t("wholesaleFrom", { count: category.wholesale_min_qty })}</span>
          ) : null}
          {folded && childCount ? <span className={cn(chip, "bg-muted text-soft-foreground")}>{t("childCount", { count: childCount })}</span> : null}
          {count > 0 ? (
            <Link
              href={`/admin/products?category_id=${category.id}`}
              className="relative z-10 text-sm font-medium text-primary tabular-nums hover:underline"
            >
              {t("products", { count })}
            </Link>
          ) : (
            <span className="text-sm text-soft-foreground">{t("emptyCategory")}</span>
          )}
        </span>
      </div>

      <span className="relative z-10 flex shrink-0 items-center">
        {top ? (
          <Link
            href={`/admin/categories/new?parent=${category.id}`}
            className="inline-flex h-9 items-center gap-1 rounded-md px-2 text-sm font-medium text-primary hover:bg-brand-soft"
          >
            <Plus className="size-4" aria-hidden />
            {t("addChildShort")}
          </Link>
        ) : null}
        {top && childCount ? (
          <button
            type="button"
            onClick={() => setFolded(category.id, !folded)}
            aria-expanded={!folded}
            aria-label={folded ? t("unfold", { name }) : t("fold", { name })}
            className="flex size-9 items-center justify-center rounded-md text-soft-foreground transition-colors duration-200 hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <ChevronDown className={cn("size-4.5 transition-transform duration-200", folded && "rotate-90")} aria-hidden />
          </button>
        ) : null}
        <CategoryMenu category={category} />
      </span>
    </div>
  );
}

/** The category's picture (36px), or a folder icon when it has none or it fails to load. */
function CategoryThumb({ src }: { src: string | undefined }) {
  const [failed, setFailed] = useState<string>();
  if (!src || failed === src) {
    return (
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted">
        <FolderTree className="size-4.5 text-muted-foreground" aria-hidden />
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- already resized by the server.
    <img
      src={src}
      alt=""
      width={36}
      height={36}
      loading="lazy"
      // An image that failed before the page's JS loaded never fires onError: checked when it mounts.
      ref={(img) => {
        if (img?.complete && img.naturalWidth === 0) setFailed(src);
      }}
      onError={() => setFailed(src)}
      className="size-9 shrink-0 rounded-lg bg-muted object-cover"
    />
  );
}

/** "⋯": edit, and show / hide in the store (PATCH is_visible). The page is read again after a change. */
function CategoryMenu({ category }: { category: AdminCategory }) {
  const t = useTranslations("Categories.menu");
  const router = useRouter();
  const save = useSaveCategory(category.id);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [refreshing, startRefresh] = useTransition();
  const busy = save.isPending || refreshing;
  const visible = category.is_visible !== false;
  const item =
    "flex h-10 w-full items-center gap-2 rounded-md px-2.5 text-start text-sm hover:bg-muted focus-visible:bg-muted focus-visible:outline-none disabled:opacity-60";

  function toggle() {
    setError(undefined);
    save.mutate(
      { is_visible: !visible },
      {
        onSuccess: () =>
          startRefresh(() => {
            router.refresh();
            setOpen(false);
          }),
        onError: (failure) => setError((failure instanceof ApiError && failure.message) || t("error")),
      },
    );
  }

  return (
    <Popover open={open} onOpenChange={(next) => (busy ? undefined : setOpen(next))}>
      <PopoverTrigger
        aria-label={t("label", { name: category.name_ar ?? "" })}
        className="flex size-9 items-center justify-center rounded-md text-soft-foreground transition-colors duration-200 hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        {busy ? <LoaderCircle className="size-4.5 animate-spin" aria-hidden /> : <Ellipsis className="size-5" aria-hidden />}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-56 gap-0 p-1.5">
        <Link href={`/admin/categories/${category.id}`} onClick={() => setOpen(false)} className={item}>
          <Pencil className="size-4 text-soft-foreground" aria-hidden />
          {t("edit")}
        </Link>
        <button type="button" disabled={busy} onClick={toggle} className={item}>
          {visible ? <EyeOff className="size-4 text-soft-foreground" aria-hidden /> : <Eye className="size-4 text-soft-foreground" aria-hidden />}
          {visible ? t("hide") : t("show")}
        </button>
        {error ? (
          <p role="alert" className="mt-1 rounded-md bg-destructive/10 px-2.5 py-2 text-xs text-destructive">
            {error}
          </p>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}
