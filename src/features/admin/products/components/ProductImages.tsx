"use client";

import { Fragment, useEffect, useId, useRef, useState, useTransition, type DragEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type Announcements, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ImagePlus, Images, LoaderCircle, Plus, RotateCcw, Trash2 } from "lucide-react";
import { ActionDialog } from "@/components/admin/ActionDialog";
import { useToast } from "@/components/admin/Toast";
import { Dialog } from "@/components/admin/ui/dialog";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger } from "@/components/admin/ui/select";
import { UPLOAD_MAX_BYTES, UPLOAD_TYPES } from "@/features/admin/uploads/hooks";
import { ApiError } from "@/lib/api/errors";
import { compressImage } from "@/lib/image-compress";
import { cn } from "@/lib/utils";
import { GroupIcon, groupHeadClass } from "@/components/admin/GroupHead";
import { useDeleteProductImage, useSetImageColour, useSortProductImages, useUploadProductImages } from "../hooks";
import type { AdminProductImage } from "../schemas";

/** Owner's limit for one product (the server allows 15). */
export const MAX_PRODUCT_IMAGES = 10;
/** The add button / drop zone: the readiness card's "one image" item moves the focus here. */
export const IMAGES_ADD_ID = "product-images-add";

/** A picture picked on the new product page: uploaded once the product is created. */
export type QueuedImage = { key: string; file: File; preview: string };

type Upload = { key: string; file: File; preview: string; progress: number; error?: string };

/** An option value of the product a picture can belong to (`hex` for a colour). */
export type ImageColour = { id: number; label: string; hex: string | null };
/** One of the product's option types whose values can carry pictures, with its values in use. */
export type ImageOptionGroup = { id: number; name: string; values: ImageColour[] };

type Props =
  | { productId: number; images: AdminProductImage[]; colours: ImageOptionGroup[]; queue?: never; onQueue?: never }
  | { productId?: undefined; images?: never; colours?: never; queue: QueuedImage[]; onQueue: (next: QueuedImage[]) => void };

/** A tile in the grid, whatever its state. `colourId`: a saved picture's colour, null when general. */
type Tile = { key: string; src?: string; imageId?: number; colourId?: number | null; processing?: boolean; upload?: Upload };

let nextKey = 0;
const newKey = () => `local-${++nextKey}`;

/**
 * The product's pictures (SRS §6.5, owner's design): drop, pick or paste (Ctrl+V) up to 10 JPG / PNG /
 * WebP pictures. Each is made smaller in the browser first (1600px, WebP), then uploaded with a
 * progress bar. The first picture is the cover; drag a picture to change the order. On the new
 * product page nothing is sent yet: the pictures wait in `queue` and the form uploads them after
 * "create product".
 * A product with colours (a swatch option type): each saved picture has a small "colour" menu, general
 * by default. The store shows the chosen colour's pictures first, then the general ones (SRS §2.6).
 */
export function ProductImages(props: Props) {
  const t = useTranslations("Products.images");
  const router = useRouter();
  const toast = useToast();
  const titleId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const [refreshing, startRefresh] = useTransition();
  const saved = props.productId !== undefined;
  const productId = props.productId ?? 0;

  // The new product page: tiles are the queue. A saved product: the server's pictures in their order,
  // then the uploads in progress. The order is kept here too, so a drag shows at once.
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [previews, setPreviews] = useState<Record<number, string>>({});
  const serverImages = props.images ?? [];
  const [order, setOrder] = useState<number[]>(() => serverImages.map((image) => image.id));
  // A colour just picked, shown at once while it saves (dropped when the server's list arrives).
  const [colourOf, setColourOf] = useState<Record<number, number | null>>({});
  const [source, setSource] = useState(props.images);
  if (props.images !== source) {
    setSource(props.images);
    setOrder(serverImages.map((image) => image.id));
    setColourOf({});
  }
  const colours = props.colours ?? [];
  const byId = new Map(serverImages.map((image) => [image.id, image]));
  const savedTiles: Tile[] = order
    .map((imageId) => byId.get(imageId))
    .filter((image) => image !== undefined)
    .map((image) => ({
      key: `image-${image.id}`,
      imageId: image.id,
      colourId: image.id in colourOf ? colourOf[image.id] : (image.option_value_id ?? null),
      src: image.image?.md ?? previews[image.id],
      processing: image.processing && !image.image,
    }));
  const tiles: Tile[] = saved
    ? [...savedTiles, ...uploads.map((upload) => ({ key: upload.key, src: upload.preview, upload }))]
    : props.queue.map((item) => ({ key: item.key, src: item.preview }));
  const count = tiles.length;
  const room = MAX_PRODUCT_IMAGES - count;

  const upload = useUploadProductImages();
  const sort = useSortProductImages(productId);
  const remove = useDeleteProductImage(productId);
  const setColour = useSetImageColour(productId);
  const [confirm, setConfirm] = useState<number | null>(null);
  const [removeError, setRemoveError] = useState<string>();

  // The server converts pictures in its queue: look again until none is still being prepared, less
  // and less often (3 to 30 seconds) in case its queue is stopped.
  const processing = savedTiles.some((tile) => tile.processing);
  const looks = useRef(0);
  useEffect(() => {
    if (!processing) {
      looks.current = 0;
      return;
    }
    const wait = Math.min(3000 * 1.5 ** looks.current, 30_000);
    const timer = window.setTimeout(() => {
      looks.current += 1;
      startRefresh(() => router.refresh());
    }, wait);
    return () => window.clearTimeout(timer);
  }, [processing, props.images, router]);

  /** Checks, shrinks and adds the picked files: queued on the new page, uploaded one by one otherwise. */
  async function add(files: File[]) {
    if (files.length === 0) return;
    const found: string[] = [];
    let accepted = files.filter((file) => {
      if ((UPLOAD_TYPES as readonly string[]).includes(file.type)) return true;
      found.push(t("errorType", { name: file.name }));
      return false;
    });
    if (accepted.length > room) {
      found.push(t("errorCount", { max: MAX_PRODUCT_IMAGES }));
      accepted = accepted.slice(0, Math.max(room, 0));
    }
    const ready: File[] = [];
    for (const file of accepted) {
      const small = await compressImage(file);
      if (small.size > UPLOAD_MAX_BYTES) found.push(t("errorSize", { name: file.name }));
      else ready.push(small);
    }
    setProblems(found);
    if (ready.length === 0) return;

    if (!saved) {
      props.onQueue([...props.queue, ...ready.map((file) => ({ key: newKey(), file, preview: URL.createObjectURL(file) }))]);
      return;
    }
    const added = ready.map((file) => ({ key: newKey(), file, preview: URL.createObjectURL(file), progress: 0 }));
    setUploads((list) => [...list, ...added]);
    for (const item of added) await send(item);
  }

  async function send(item: Upload) {
    const patch = (change: Partial<Upload>) => setUploads((list) => list.map((u) => (u.key === item.key ? { ...u, ...change } : u)));
    patch({ progress: 0, error: undefined });
    try {
      const [image] = await upload.mutateAsync({ id: productId, files: [item.file], onProgress: (progress) => patch({ progress }) });
      if (image) {
        // Keep showing the local picture while the server is still preparing its sizes.
        setPreviews((all) => ({ ...all, [image.id]: item.preview }));
        setOrder((list) => (list.includes(image.id) ? list : [...list, image.id]));
      }
      setUploads((list) => list.filter((u) => u.key !== item.key));
      looks.current = 0;
      startRefresh(() => router.refresh());
    } catch (failure) {
      const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
      const field = Object.values(apiError.fieldErrors)[0]?.[0];
      patch({ error: field ?? (apiError.message || t("errorUpload")) });
    }
  }

  function reorder(keys: string[]) {
    if (!saved) {
      props.onQueue(keys.map((key) => props.queue.find((item) => item.key === key)).filter((item) => item !== undefined));
      return;
    }
    const before = order;
    const next = keys.map((key) => savedTiles.find((tile) => tile.key === key)?.imageId).filter((id) => id !== undefined);
    setOrder(next);
    sort.mutate(next, {
      onSuccess: () => startRefresh(() => router.refresh()),
      onError: (failure) => {
        setOrder(before);
        toast.show({ kind: "error", text: (failure instanceof ApiError && failure.message) || t("errorSort") });
      },
    });
  }

  function discard(tile: Tile) {
    if (tile.imageId !== undefined) {
      setRemoveError(undefined);
      setConfirm(tile.imageId);
    } else if (tile.upload) {
      URL.revokeObjectURL(tile.upload.preview);
      setUploads((list) => list.filter((u) => u.key !== tile.key));
    } else if (!saved) {
      const item = props.queue.find((q) => q.key === tile.key);
      if (item) URL.revokeObjectURL(item.preview);
      props.onQueue(props.queue.filter((q) => q.key !== tile.key));
    }
  }

  function pickColour(imageId: number, valueId: number | null) {
    setColourOf((all) => ({ ...all, [imageId]: valueId }));
    setColour.mutate(
      { imageId, valueId },
      {
        onSuccess: () => startRefresh(() => router.refresh()),
        onError: (failure) => {
          setColourOf((all) => {
            const rest = { ...all };
            delete rest[imageId];
            return rest;
          });
          toast.show({ kind: "error", text: (failure instanceof ApiError && failure.message) || t("errorColour") });
        },
      },
    );
  }

  function removeSaved(imageId: number) {
    remove.mutate(imageId, {
      onSuccess: () => {
        setOrder((list) => list.filter((id) => id !== imageId));
        startRefresh(() => {
          setConfirm(null);
          router.refresh();
        });
      },
      onError: (failure) => setRemoveError((failure instanceof ApiError && failure.message) || t("errorDelete")),
    });
  }

  // Ctrl+V anywhere on the page adds copied pictures, unless the cursor is in a text field.
  const addRef = useRef(add);
  useEffect(() => {
    addRef.current = add;
  });
  useEffect(() => {
    function paste(event: ClipboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, [contenteditable='true']")) return;
      const files = [...(event.clipboardData?.files ?? [])].filter((file) => file.type.startsWith("image/"));
      if (files.length === 0) return;
      event.preventDefault();
      void addRef.current(files);
    }
    window.addEventListener("paste", paste);
    return () => window.removeEventListener("paste", paste);
  }, []);

  const dropProps = {
    onDragOver: (event: DragEvent) => {
      if (![...event.dataTransfer.types].includes("Files")) return;
      event.preventDefault();
      setDragging(true);
    },
    onDragLeave: (event: DragEvent) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
    },
    onDrop: (event: DragEvent) => {
      if (event.dataTransfer.files.length === 0) return;
      event.preventDefault();
      setDragging(false);
      void add([...event.dataTransfer.files]);
    },
  };

  const pick = () => input.current?.click();
  const busyUploading = uploads.some((u) => !u.error);

  return (
    <section aria-labelledby={titleId} className="rounded-xl border border-line bg-card p-4 sm:p-5" {...dropProps}>
      <div className={cn(groupHeadClass, "mb-4")}>
        <GroupIcon icon={Images} />
        <h2 id={titleId} className="min-w-0 flex-1 text-[0.9375rem]/6 font-semibold text-title">
          {t("title")}
        </h2>
        <span className="text-sm text-soft-foreground tabular-nums">{t("count", { count, max: MAX_PRODUCT_IMAGES })}</span>
      </div>

      <input
        ref={input}
        type="file"
        aria-label={t("pick")}
        accept={UPLOAD_TYPES.join(",")}
        multiple
        hidden
        onChange={(event) => {
          void add([...(event.target.files ?? [])]);
          event.target.value = "";
        }}
      />

      {count === 0 ? (
        <div
          className={cn(
            "flex flex-col items-center gap-2 rounded-xl border-[1.5px] border-dashed border-sec-solid/60 bg-card px-4 py-8 text-center transition-colors duration-200",
            dragging && "border-sec-solid bg-sec-tint",
          )}
        >
          <ImagePlus className="size-8 text-sec-solid" aria-hidden />
          <p className="font-semibold">{t("emptyTitle")}</p>
          <p className="max-w-sm text-[0.8125rem] text-soft-foreground">{t("emptyText")}</p>
          <button
            id={IMAGES_ADD_ID}
            type="button"
            onClick={pick}
            className="mt-2 h-10 rounded-lg bg-background px-4 text-sm font-medium text-primary ring-1 ring-input transition-colors duration-200 hover:bg-brand-soft focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            {t("pick")}
          </button>
        </div>
      ) : (
        <ImageGrid
          tiles={tiles}
          sortable={!busyUploading && !refreshing}
          onReorder={reorder}
          renderTile={(tile, index) => (
            <TileView
              tile={tile}
              cover={index === 0}
              label={t("tileLabel", { position: index + 1 })}
              onRemove={() => discard(tile)}
              onRetry={tile.upload ? () => void send(tile.upload as Upload) : undefined}
              colour={
                colours.length > 0 && tile.imageId !== undefined ? (
                  <ColourPick groups={colours} value={tile.colourId ?? null} onChange={(valueId) => pickColour(tile.imageId as number, valueId)} />
                ) : null
              }
            />
          )}
          addButton={
            room > 0 ? (
              <button
                id={IMAGES_ADD_ID}
                type="button"
                onClick={pick}
                className={cn(
                  "flex aspect-square size-full flex-col items-center justify-center gap-1 rounded-xl border-[1.5px] border-dashed border-sec-solid/60 bg-card text-sm font-medium text-primary transition-colors duration-200 hover:bg-brand-soft focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                  dragging && "border-sec-solid bg-sec-tint",
                )}
              >
                <Plus className="size-5" aria-hidden />
                {t("add")}
              </button>
            ) : null
          }
        />
      )}

      <p className="mt-3 text-[0.8125rem] text-soft-foreground">{count > 0 ? t("hint") : t("rules")}</p>
      {count > 0 && colours.length > 0 ? <p className="mt-1 text-[0.8125rem] text-soft-foreground">{t("colourHint")}</p> : null}
      {problems.length ? (
        <ul role="alert" className="mt-2 grid gap-1 text-[0.8125rem] text-destructive">
          {problems.map((problem) => (
            <li key={problem}>{problem}</li>
          ))}
        </ul>
      ) : null}

      <Dialog open={confirm !== null} onOpenChange={(next) => !next && !remove.isPending && setConfirm(null)}>
        {confirm !== null ? (
          <ActionDialog
            title={t("deleteTitle")}
            description={t("deleteText")}
            submitLabel={t("delete")}
            destructive
            busy={remove.isPending || refreshing}
            error={removeError}
            onSubmit={() => removeSaved(confirm)}
          />
        ) : null}
      </Dialog>
    </section>
  );
}

/** The grid: the cover takes 2×2, the rest are squares. Drag a picture (mouse, touch, keyboard) to move it. */
function ImageGrid({
  tiles,
  sortable,
  onReorder,
  renderTile,
  addButton,
}: {
  tiles: Tile[];
  sortable: boolean;
  onReorder: (keys: string[]) => void;
  renderTile: (tile: Tile, index: number) => ReactNode;
  addButton: ReactNode;
}) {
  const t = useTranslations("Products.images");
  const id = useId();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const keys = tiles.map((tile) => tile.key);
  const position = (key: string | number | undefined) => keys.indexOf(String(key)) + 1;
  const announcements: Announcements = {
    onDragStart: ({ active }) => t("dragStart", { position: position(active.id) }),
    onDragOver: ({ over }) => (over ? t("dragOver", { position: position(over.id) }) : undefined),
    onDragEnd: ({ over }) => (over ? t("dragEnd", { position: position(over.id) }) : undefined),
    onDragCancel: () => t("dragCancel"),
  };

  function end({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const from = keys.indexOf(String(active.id));
    const to = keys.indexOf(String(over.id));
    if (from < 0 || to < 0) return;
    onReorder(arrayMove(keys, from, to));
  }

  return (
    <DndContext
      id={id}
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={end}
      accessibility={{ announcements, screenReaderInstructions: { draggable: t("dragHelp") } }}
    >
      <SortableContext items={keys} strategy={rectSortingStrategy} disabled={!sortable}>
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {tiles.map((tile, index) => (
            <SortableTile key={tile.key} id={tile.key} cover={index === 0}>
              {renderTile(tile, index)}
            </SortableTile>
          ))}
          {addButton ? <li>{addButton}</li> : null}
        </ul>
      </SortableContext>
    </DndContext>
  );
}

function SortableTile({ id, cover, children }: { id: string; cover: boolean; children: ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <li
      ref={setNodeRef}
      // The drag position changes every frame: dnd-kit gives it as a style (no class can hold it).
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn("relative touch-manipulation", cover && "col-span-2 row-span-2", isDragging && "z-10 opacity-90 shadow-lg")}
      {...attributes}
      {...listeners}
    >
      {children}
    </li>
  );
}

function TileView({
  tile,
  cover,
  label,
  onRemove,
  onRetry,
  colour,
}: {
  tile: Tile;
  cover: boolean;
  label: string;
  onRemove: () => void;
  onRetry?: () => void;
  /** The colour menu, at the bottom of a saved picture of a product with colours. */
  colour?: ReactNode;
}) {
  const t = useTranslations("Products.images");
  const upload = tile.upload;
  const percent = upload ? Math.round(upload.progress * 100) : 0;

  return (
    <div
      aria-label={label}
      className={cn("relative aspect-square cursor-grab overflow-hidden rounded-xl bg-muted active:cursor-grabbing", cover ? "ring-2 ring-primary" : "ring-1 ring-foreground/10")}
    >
      {tile.src ? (
        // eslint-disable-next-line @next/next/no-img-element -- server sizes or a local preview (blob:), no resize needed.
        <img src={tile.src} alt="" draggable={false} className="size-full object-cover" />
      ) : null}

      {cover ? (
        <span className="absolute start-2 top-2 rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">{t("cover")}</span>
      ) : null}

      <button
        type="button"
        aria-label={t("remove")}
        title={t("remove")}
        onPointerDown={(event) => event.stopPropagation()}
        onKeyDown={(event) => event.stopPropagation()}
        onClick={onRemove}
        className="absolute end-1.5 top-1.5 flex size-[26px] items-center justify-center rounded-full bg-white/85 text-foreground shadow-sm transition-colors duration-200 hover:bg-white hover:text-destructive focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <Trash2 className="size-3.5" aria-hidden />
      </button>

      {colour && !tile.processing ? <div className="absolute inset-x-1.5 bottom-1.5">{colour}</div> : null}

      {tile.processing ? (
        <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1.5 bg-black/55 py-1 text-xs text-white">
          <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
          {t("processing")}
        </span>
      ) : null}

      {upload && !upload.error ? (
        <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/40 px-3 text-white">
          <span className="font-latin text-sm font-semibold tabular-nums" dir="ltr">
            {percent}%
          </span>
          <span className="h-1.5 w-full overflow-hidden rounded-full bg-white/40" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label={t("uploading")}>
            {/* A measured value, not a colour: the only way to draw the progress. */}
            <span className="block h-full rounded-full bg-white transition-[width] duration-200" style={{ width: `${percent}%` }} />
          </span>
        </span>
      ) : null}

      {upload?.error ? (
        <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/60 px-2 text-center text-white">
          <span className="line-clamp-3 text-xs">{upload.error}</span>
          {onRetry ? (
            <button
              type="button"
              onPointerDown={(event) => event.stopPropagation()}
              onKeyDown={(event) => event.stopPropagation()}
              onClick={onRetry}
              className="flex h-8 items-center gap-1 rounded-md bg-white px-2.5 text-xs font-semibold text-foreground"
            >
              <RotateCcw className="size-3.5" aria-hidden />
              {t("retry")}
            </button>
          ) : null}
        </span>
      ) : null}
    </div>
  );
}

/**
 * The option value of one picture: "General" or one of the product's values, grouped under their
 * option's name, with the colour's dot beside a colour. Saved as soon as it changes. It stops the
 * drag sensors, so choosing never starts moving the picture.
 */
function ColourPick({ groups, value, onChange }: { groups: ImageOptionGroup[]; value: number | null; onChange: (valueId: number | null) => void }) {
  const t = useTranslations("Products.images");
  const chosen = groups.flatMap((group) => group.values).find((each) => each.id === value) ?? null;

  return (
    <Select
      value={chosen ? String(chosen.id) : GENERAL}
      onValueChange={(next) => onChange(next === GENERAL || next === null ? null : Number(next))}
    >
      <SelectTrigger
        size="sm"
        aria-label={t("colour")}
        onPointerDown={(event) => event.stopPropagation()}
        onKeyDown={(event) => event.stopPropagation()}
        className="w-full rounded-full border-transparent bg-white/95 text-xs font-medium text-foreground shadow-sm hover:bg-white"
      >
        <span className="flex min-w-0 items-center gap-1.5">
          <ValueDot hex={chosen?.hex ?? null} general={!chosen} />
          <span className="truncate">{chosen?.label ?? t("general")}</span>
        </span>
      </SelectTrigger>
      {/* React events cross the portal: stop them here too, or a tap in the list would start a drag. */}
      <SelectContent
        alignItemWithTrigger={false}
        onPointerDown={(event) => event.stopPropagation()}
        onKeyDown={(event) => event.stopPropagation()}
        className="min-w-44"
      >
        <SelectGroup>
          <SelectItem value={GENERAL}>
            <ValueDot hex={null} general />
            {t("general")}
          </SelectItem>
        </SelectGroup>
        {groups.map((group) => (
          <Fragment key={group.id}>
            <SelectSeparator />
            <SelectGroup>
              <SelectLabel>{group.name}</SelectLabel>
              {group.values.map((each) => (
                <SelectItem key={each.id} value={String(each.id)}>
                  <ValueDot hex={each.hex} />
                  {each.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </Fragment>
        ))}
      </SelectContent>
    </Select>
  );
}

/** The menu's value for a general picture (a select value cannot be null here). */
const GENERAL = "general";

/** A colour's dot (the API's own colour, the one allowed inline style), a dashed ring for "General", nothing otherwise. */
function ValueDot({ hex, general = false }: { hex: string | null; general?: boolean }) {
  if (general) return <span className="size-3 shrink-0 rounded-full border border-dashed border-muted-foreground" aria-hidden />;
  if (!hex) return null;
  return <span className="size-3 shrink-0 rounded-full ring-1 ring-foreground/20" style={{ backgroundColor: hex }} aria-hidden />;
}
