"use client";

import { useId, type ReactNode } from "react";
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
import { GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";

/** What a sortable item needs: its id, and its Arabic name for the handle's label and announcements. */
export type SortableEntry = { id: number; name_ar?: string };

/**
 * A list sorted by dragging a handle (mouse, touch, keyboard), with screen reader announcements in
 * Arabic. Each list has its own drag context, so nested lists never mix (an item moves among its
 * siblings only). `onReorder` gets the ids in their new order; the caller saves them.
 */
export function SortableList<T extends SortableEntry>({
  items,
  onReorder,
  renderItem,
  className,
  itemClassName,
}: {
  items: T[];
  onReorder: (ids: number[]) => void;
  /** Gets the drag handle to place inside the item. */
  renderItem: (item: T, handle: ReactNode) => ReactNode;
  className?: string;
  itemClassName?: string;
}) {
  const t = useTranslations("Sortable");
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
          {items.map((item) => (
            <SortableItem
              key={item.id}
              id={item.id}
              label={t("handle", { name: item.name_ar ?? "" })}
              className={itemClassName}
              render={(handle) => renderItem(item, handle)}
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
  render: (handle: ReactNode) => ReactNode;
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
