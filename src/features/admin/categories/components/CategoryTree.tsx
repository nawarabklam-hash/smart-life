"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ChevronLeft, EyeOff, GripVertical, Plus } from "lucide-react";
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
      <SortableLevel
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
              <SortableLevel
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

/** One sortable level. Each level has its own drag context, so an item can only move among its siblings. */
function SortableLevel({
  items,
  onReorder,
  renderItem,
  className,
  itemClassName,
}: {
  items: AdminCategory[];
  onReorder: (ids: number[]) => void;
  /** Gets the drag handle to place inside the item. */
  renderItem: (category: AdminCategory, handle: React.ReactNode) => React.ReactNode;
  className?: string;
  itemClassName?: string;
}) {
  const t = useTranslations("Categories.drag");
  // A stable id keeps the server and browser markup the same (dnd-kit's ids would differ otherwise).
  const id = useId();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const nameOf = (key: string | number | undefined) => items.find((c) => c.id === key)?.name_ar ?? "";
  const positionOf = (key: string | number | undefined) => items.findIndex((c) => c.id === key) + 1;
  const announcements: Announcements = {
    onDragStart: ({ active }) => t("start", { name: nameOf(active.id) }),
    onDragOver: ({ active, over }) => (over ? t("over", { name: nameOf(active.id), position: positionOf(over.id) }) : undefined),
    onDragEnd: ({ active, over }) => (over ? t("end", { name: nameOf(active.id), position: positionOf(over.id) }) : undefined),
    onDragCancel: ({ active }) => t("cancel", { name: nameOf(active.id) }),
  };

  function end({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const from = items.findIndex((c) => c.id === active.id);
    const to = items.findIndex((c) => c.id === over.id);
    if (from < 0 || to < 0) return;
    onReorder(arrayMove(items, from, to).map((c) => c.id));
  }

  return (
    <DndContext
      id={id}
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={end}
      accessibility={{ announcements, screenReaderInstructions: { draggable: t("instructions") } }}
    >
      <SortableContext items={items.map((c) => c.id)} strategy={verticalListSortingStrategy}>
        <ul className={className}>
          {items.map((category) => (
            <SortableItem
              key={category.id}
              id={category.id}
              label={t("handle", { name: category.name_ar ?? "" })}
              className={itemClassName}
              render={(handle) => renderItem(category, handle)}
            />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}

/** A list item that moves while dragged; it hands its drag handle to `render` to place. */
function SortableItem({
  id,
  label,
  className,
  render,
}: {
  id: number;
  label: string;
  className?: string;
  render: (handle: React.ReactNode) => React.ReactNode;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });

  const handle = (
    <button
      type="button"
      ref={setActivatorNodeRef}
      {...attributes}
      {...listeners}
      aria-label={label}
      className="flex w-11 shrink-0 cursor-grab touch-none items-center justify-center text-muted-foreground hover:text-foreground focus-visible:rounded-md focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none focus-visible:ring-inset active:cursor-grabbing"
    >
      <GripVertical className="size-5" aria-hidden />
    </button>
  );

  return (
    <li
      ref={setNodeRef}
      // The drag position changes every frame: dnd-kit gives it as a style (no class can hold it).
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn("relative", className, isDragging && "z-10 shadow-lg")}
    >
      {render(handle)}
    </li>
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
