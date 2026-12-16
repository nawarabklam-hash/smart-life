"use client";

import { useId, useState, type KeyboardEvent, type ReactNode } from "react";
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
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { EyeOff, LoaderCircle, Plus, X } from "lucide-react";
import { formInputClass } from "@/components/admin/FormParts";
import { Button } from "@/components/admin/ui/button";
import { Input } from "@/components/admin/ui/input";
import { cn } from "@/lib/utils";
import { hexPattern, sameValueName, type Chip } from "../schemas";

/**
 * The values of a type as chips (owner's design): type a value and press Enter (or +) to add it,
 * drag a chip to reorder, X to remove. A colour type asks for a colour with each new value.
 * The same names twice are refused here (the server refuses them too). What "add", "remove" and
 * "reorder" do (a queue on a new type, the API on a saved one) is the caller's business.
 */
export function ValueChips({
  chips,
  swatch,
  numeric = false,
  onAdd,
  onRemove,
  onReorder,
  onOpen,
  onColor,
  canRemove,
}: {
  chips: Chip[];
  swatch: boolean;
  /** The type has a unit (saved): a value is a number only (REQ13 4). */
  numeric?: boolean;
  /** Resolves with an error message to show, or undefined when the value was added. */
  onAdd: (name: string, color: string | null) => Promise<string | undefined>;
  onRemove: (chip: Chip) => void;
  onReorder: (ids: number[]) => void;
  /** A tap on a saved chip opens it (names, colour, hidden). */
  onOpen?: (chip: Chip) => void;
  /** A queued chip's colour is changed in place. */
  onColor?: (chip: Chip, color: string) => void;
  canRemove: (chip: Chip) => boolean;
}) {
  const t = useTranslations("OptionTypes.chips");
  const ids = useId();
  const [name, setName] = useState("");
  const [color, setColor] = useState<string | null>(null);
  const [error, setError] = useState<string | undefined>();
  const [adding, setAdding] = useState(false);

  async function add() {
    const trimmed = name.trim();
    if (adding || trimmed === "") return;
    if (chips.some((chip) => sameValueName(chip.name_ar, trimmed))) {
      setError(t("duplicate", { name: trimmed }));
      return;
    }
    if (swatch && !color) {
      setError(t("colorFirst"));
      return;
    }
    setError(undefined);
    setAdding(true);
    const failure = await onAdd(trimmed, swatch ? color : null);
    setAdding(false);
    if (failure) {
      setError(failure);
      return;
    }
    setName("");
    setColor(null);
  }

  function keyDown(event: KeyboardEvent<HTMLInputElement>) {
    // Enter adds the value; it never submits the type's form around it.
    if (event.key === "Enter" && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void add();
    }
  }

  return (
    <div className="grid gap-3">
      <div className="flex items-stretch gap-2">
        {swatch ? (
          <label
            className={cn(
              "relative flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg ring-1 ring-input",
              !color && "bg-row-hover",
            )}
          >
            <span className="sr-only">{t("pickColor")}</span>
            {color ? (
              <span aria-hidden className="size-6 rounded-full ring-1 ring-foreground/20" style={{ backgroundColor: color }} />
            ) : (
              <span aria-hidden className="size-6 rounded-full border-2 border-dashed border-drop-line" />
            )}
            <input
              type="color"
              value={color ?? "#000000"}
              onChange={(event) => {
                setColor(event.target.value.toUpperCase());
                setError(undefined);
              }}
              className="absolute inset-0 cursor-pointer opacity-0"
            />
          </label>
        ) : null}
        <Input
          id={`${ids}-new`}
          aria-label={t("label")}
          aria-describedby={`${ids}-help`}
          aria-invalid={!!error}
          placeholder={numeric ? t("placeholderNumber") : swatch ? t("placeholderColor") : t("placeholder")}
          inputMode={numeric ? "decimal" : undefined}
          dir={numeric ? "ltr" : undefined}
          autoComplete="off"
          maxLength={60}
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setError(undefined);
          }}
          onKeyDown={keyDown}
          className={cn(formInputClass, "min-w-0 flex-1")}
        />
        <Button
          type="button"
          variant="outline"
          aria-label={t("add")}
          disabled={adding || name.trim() === ""}
          onClick={() => void add()}
          className="size-11 shrink-0 rounded-lg p-0"
        >
          {adding ? <LoaderCircle className="size-4.5 animate-spin" aria-hidden /> : <Plus className="size-4.5" aria-hidden />}
        </Button>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : (
        <p id={`${ids}-help`} className="text-[0.8125rem] text-soft-foreground">
          {chips.length > 1 ? t("helpSort") : t("help")}
        </p>
      )}

      {chips.length === 0 ? (
        <p className="rounded-lg border border-dashed border-input bg-drop px-3 py-5 text-center text-sm text-soft-foreground">
          {t("empty")}
        </p>
      ) : (
        <ChipGrid chips={chips} onReorder={onReorder}>
          {(chip) => (
            <ChipView
              chip={chip}
              swatch={swatch}
              onOpen={onOpen}
              onColor={onColor}
              onRemove={canRemove(chip) ? () => onRemove(chip) : undefined}
            />
          )}
        </ChipGrid>
      )}
    </div>
  );
}

function ChipGrid({
  chips,
  onReorder,
  children,
}: {
  chips: Chip[];
  onReorder: (ids: number[]) => void;
  children: (chip: Chip) => ReactNode;
}) {
  const t = useTranslations("Sortable");
  const id = useId();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const nameOf = (key: string | number | undefined) => chips.find((chip) => chip.id === key)?.name_ar ?? "";
  const positionOf = (key: string | number | undefined) => chips.findIndex((chip) => chip.id === key) + 1;
  const announcements: Announcements = {
    onDragStart: ({ active }) => t("start", { name: nameOf(active.id) }),
    onDragOver: ({ active, over }) => (over ? t("over", { name: nameOf(active.id), position: positionOf(over.id) }) : undefined),
    onDragEnd: ({ active, over }) => (over ? t("end", { name: nameOf(active.id), position: positionOf(over.id) }) : undefined),
    onDragCancel: ({ active }) => t("cancel", { name: nameOf(active.id) }),
  };

  function end({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const from = chips.findIndex((chip) => chip.id === active.id);
    const to = chips.findIndex((chip) => chip.id === over.id);
    if (from < 0 || to < 0) return;
    onReorder(arrayMove(chips, from, to).map((chip) => chip.id));
  }

  return (
    <DndContext
      id={id}
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={end}
      accessibility={{ announcements, screenReaderInstructions: { draggable: t("instructions") } }}
    >
      <SortableContext items={chips.map((chip) => chip.id)} strategy={rectSortingStrategy}>
        <ul className="flex flex-wrap gap-2">
          {chips.map((chip) => (
            <SortableChip key={chip.id} id={chip.id} label={t("handle", { name: chip.name_ar })}>
              {children(chip)}
            </SortableChip>
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}

function SortableChip({ id, label, children }: { id: number; label: string; children: ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <li
      ref={setNodeRef}
      // The drag position changes every frame: dnd-kit gives it as a style (no class can hold it).
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn("touch-manipulation rounded-full", isDragging && "relative z-10 shadow-lg")}
      {...attributes}
      aria-label={label}
      {...listeners}
    >
      {children}
    </li>
  );
}

function ChipView({
  chip,
  swatch,
  onOpen,
  onColor,
  onRemove,
}: {
  chip: Chip;
  swatch: boolean;
  onOpen?: (chip: Chip) => void;
  onColor?: (chip: Chip, color: string) => void;
  onRemove?: () => void;
}) {
  const t = useTranslations("OptionTypes.chips");
  const color = chip.color_hex && hexPattern.test(chip.color_hex) ? chip.color_hex : null;
  const dot = color ? (
    <span aria-hidden className="size-4 shrink-0 rounded-full ring-1 ring-foreground/20" style={{ backgroundColor: color }} />
  ) : swatch ? (
    <span aria-hidden className="size-4 shrink-0 rounded-full border-2 border-dashed border-warning" />
  ) : null;

  return (
    <span
      className={cn(
        "inline-flex h-9 cursor-grab items-center gap-1.5 rounded-full bg-card ps-2.5 text-sm ring-1 ring-input active:cursor-grabbing",
        onRemove ? "pe-1" : "pe-3",
        chip.is_hidden && "bg-muted text-soft-foreground",
      )}
    >
      {onColor ? (
        <label className="relative flex cursor-pointer" onPointerDown={(event) => event.stopPropagation()}>
          <span className="sr-only">{t("changeColor", { name: chip.name_ar })}</span>
          {dot}
          <input
            type="color"
            value={color?.toLowerCase() ?? "#000000"}
            onChange={(event) => onColor(chip, event.target.value.toUpperCase())}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
          />
        </label>
      ) : (
        dot
      )}
      {onOpen ? (
        <button
          type="button"
          onClick={() => onOpen(chip)}
          className="rounded-sm font-medium hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          aria-label={t("open", { name: chip.name_ar })}
        >
          <bdi>{chip.label}</bdi>
        </button>
      ) : (
        <span className="font-medium">
          <bdi>{chip.label}</bdi>
        </span>
      )}
      {chip.needs_fix ? <span className="rounded-full bg-warning-soft px-1.5 text-xs font-semibold text-warning">{t("needsFix")}</span> : null}
      {chip.is_hidden ? <EyeOff className="size-3.5" aria-label={t("hidden")} /> : null}
      {chip.products_count > 0 ? (
        <span
          className="rounded-full bg-muted px-1.5 text-xs text-soft-foreground tabular-nums"
          title={t("usedTitle", { count: chip.products_count })}
        >
          {chip.products_count}
        </span>
      ) : null}
      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          onPointerDown={(event) => event.stopPropagation()}
          aria-label={t("remove", { name: chip.name_ar })}
          className="flex size-7 items-center justify-center rounded-full text-soft-foreground hover:bg-destructive/10 hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <X className="size-3.5" aria-hidden />
        </button>
      ) : null}
    </span>
  );
}
