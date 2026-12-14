"use client";

import { useEffect, useId, useRef, useState, type DragEvent } from "react";
import { useTranslations } from "next-intl";
import { ImageOff, ImagePlus, LoaderCircle, Trash2, TriangleAlert } from "lucide-react";
import { Button } from "@/components/admin/ui/button";
import { FieldDescription, FieldError, FieldLabel } from "@/components/admin/ui/field";
import { ApiError } from "@/lib/api/errors";
import { compressImage } from "@/lib/image-compress";
import { cn } from "@/lib/utils";
import { UPLOAD_MAX_BYTES, UPLOAD_TYPES, useUploadImage, type UploadPurpose } from "../hooks";

/**
 * One optional image for a form (brand logo, category image...). Picking a file uploads it at once
 * (POST /admin/uploads) and hands its `path` to the form, which sends it with the other fields on save.
 * The picked file shows from the device straight away; the saved one shows from the server.
 * "Remove" empties the path (sent as null on save). A picture can also be dropped on the preview or
 * pasted (Ctrl+V) while the field has the focus, or anywhere on the page with `pasteAnywhere` (a form
 * with one image). Photos are made smaller in the browser first (lib/image-compress).
 * `ratio`: a box the shape of where the picture goes (a banner), the whole picture shown in it, the
 * suggested size under it, and a warning when the picture's own shape is more than 10% off.
 */
export function ImageField({
  purpose,
  label,
  hint,
  saved,
  value,
  onChange,
  error,
  className,
  square = false,
  pasteAnywhere = false,
  backdrops = false,
  ratio,
  dropHint = true,
  onSrc,
}: {
  purpose: UploadPurpose;
  label: string;
  hint?: string;
  /** The image the server has now, shown while `value` is still its path. */
  saved?: { path: string; url: string } | null;
  /** The path the form will send: "" for none. */
  value: string;
  onChange: (path: string) => void;
  /** A server error for the form field (422). */
  error?: string;
  className?: string;
  /** A 96px square preview (category picture) instead of the wide logo box. */
  square?: boolean;
  /** Ctrl+V anywhere on the page adds the picture (outside text fields). */
  pasteAnywhere?: boolean;
  /** A logo: two 96px previews side by side, on white and on the dark navy (owner's design). */
  backdrops?: boolean;
  /**
   * A picture with a set shape (a banner): `box` gives the box that shape (e.g. "aspect-[16/5]"),
   * `width` / `height` the shape itself for the warning, `size` the suggested size ("1920×600").
   */
  ratio?: { width: number; height: number; box: string; size: string };
  /** The "drag or paste" line under the field; off when the form says it once for all its images. */
  dropHint?: boolean;
  /** The picture shown now (from the device or the server), for a preview elsewhere in the form. */
  onSrc?: (url: string | undefined) => void;
}) {
  const t = useTranslations("ImageField");
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const upload = useUploadImage(purpose);
  const [preview, setPreview] = useState<{ path: string; url: string } | undefined>();
  const [problem, setProblem] = useState<string | undefined>();
  const [broken, setBroken] = useState<string | undefined>();
  const [dragging, setDragging] = useState(false);
  const [compressing, setCompressing] = useState(false);
  /** The shape (width / height) of the picture shown, measured when it loads. */
  const [shape, setShape] = useState<{ src: string; value: number } | undefined>();
  const busy = upload.isPending || compressing;

  // The device preview is a blob URL: freed when it is replaced or the form goes away.
  useEffect(() => {
    if (!preview) return;
    const url = preview.url;
    return () => URL.revokeObjectURL(url);
  }, [preview]);

  const src =
    preview && preview.path === value ? preview.url : saved && saved.path === value ? saved.url : undefined;

  async function pick(original: File | undefined) {
    if (!original) return;
    setProblem(undefined);
    if (!(UPLOAD_TYPES as readonly string[]).includes(original.type)) return setProblem(t("type"));
    setCompressing(true);
    const file = await compressImage(original);
    setCompressing(false);
    if (file.size > UPLOAD_MAX_BYTES) return setProblem(t("size"));

    upload.mutate(file, {
      onSuccess: (uploaded) => {
        setPreview({ path: uploaded.path, url: URL.createObjectURL(file) });
        onChange(uploaded.path);
      },
      onError: (failure) => {
        const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
        setProblem(apiError.fieldErrors.file?.[0] ?? (apiError.message || t("error")));
      },
    });
  }

  const pickRef = useRef(pick);
  useEffect(() => {
    pickRef.current = pick;
  });
  useEffect(() => {
    if (!pasteAnywhere) return;
    function paste(event: ClipboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, [contenteditable='true']")) return;
      const file = [...(event.clipboardData?.files ?? [])].find((f) => f.type.startsWith("image/"));
      if (!file) return;
      event.preventDefault();
      void pickRef.current(file);
    }
    window.addEventListener("paste", paste);
    return () => window.removeEventListener("paste", paste);
  }, [pasteAnywhere]);

  const drop = {
    onDragOver: (event: DragEvent) => {
      if (![...event.dataTransfer.types].includes("Files")) return;
      event.preventDefault();
      setDragging(true);
    },
    onDragLeave: () => setDragging(false),
    onDrop: (event: DragEvent) => {
      const file = event.dataTransfer.files[0];
      if (!file) return;
      event.preventDefault();
      setDragging(false);
      void pick(file);
    },
  };

  const message = problem ?? error;
  const shown = Boolean(src && broken !== src && !busy);
  const shownSrc = shown ? src : undefined;

  const onSrcRef = useRef(onSrc);
  useEffect(() => {
    onSrcRef.current = onSrc;
  });
  useEffect(() => {
    onSrcRef.current?.(shownSrc);
  }, [shownSrc]);

  if (ratio) {
    const off = shape && shape.src === shownSrc && Math.abs(shape.value / (ratio.width / ratio.height) - 1) > 0.1;
    return (
      <div
        className={cn("grid content-start gap-2", className)}
        data-invalid={message ? true : undefined}
        onPaste={(event) => {
          const file = [...event.clipboardData.files].find((f) => f.type.startsWith("image/"));
          if (!file) return;
          event.preventDefault();
          void pick(file);
        }}
      >
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        <div
          {...drop}
          className={cn(
            "relative flex w-full items-center justify-center overflow-hidden rounded-xl transition-colors duration-200",
            ratio.box,
            src || value ? "bg-muted ring-1 ring-line" : "border-[1.5px] border-dashed border-sec-solid/60 bg-card",
            dragging && "border-sec-solid bg-sec-tint",
          )}
        >
          {busy ? (
            <LoaderCircle className="size-6 animate-spin text-muted-foreground" aria-label={t("uploading")} />
          ) : src && broken !== src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={src}
              alt=""
              ref={(img) => {
                if (img?.complete && img.naturalWidth === 0) setBroken(src);
              }}
              onLoad={(event) => {
                const img = event.currentTarget;
                if (img.naturalHeight > 0) setShape({ src, value: img.naturalWidth / img.naturalHeight });
              }}
              onError={() => setBroken(src)}
              className="size-full object-contain"
            />
          ) : value ? (
            <span className="flex flex-col items-center gap-1 px-2 text-center text-xs text-soft-foreground">
              <ImageOff className="size-6 text-muted-foreground" aria-hidden />
              {t("noPreview")}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => input.current?.click()}
              className="flex size-full flex-col items-center justify-center gap-1.5 px-3 text-center text-sm font-medium text-sec-text focus-visible:outline-none"
            >
              <ImagePlus className="size-7 text-sec-solid" aria-hidden />
              {t("choose")}
            </button>
          )}
        </div>
        <p className="text-[0.8125rem] text-soft-foreground">
          {t("suggested")} <bdi dir="ltr" className="font-latin tabular-nums">{ratio.size}</bdi>
        </p>
        {off ? (
          <p role="status" className="flex items-start gap-2 rounded-lg bg-warning-soft px-3 py-2 text-[0.8125rem] font-medium text-warning">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            {t("ratioOff")}
          </p>
        ) : null}
        {value ? (
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" disabled={busy} onClick={() => input.current?.click()} className="h-9 gap-1.5 rounded-lg px-3">
              <ImagePlus className="size-4" aria-hidden />
              {t("replace")}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => {
                setProblem(undefined);
                onChange("");
              }}
              className="h-9 gap-1.5 rounded-lg border-danger-line px-3 text-destructive hover:bg-danger-soft hover:text-destructive"
            >
              <Trash2 className="size-4" aria-hidden />
              {t("delete")}
            </Button>
          </div>
        ) : null}
        <input
          ref={input}
          id={id}
          type="file"
          accept={UPLOAD_TYPES.join(",")}
          className="sr-only"
          tabIndex={-1}
          onChange={(event) => {
            void pick(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
        {dropHint ? <FieldDescription>{t("dropHint")}</FieldDescription> : null}
        <FieldError errors={message ? [{ message }] : undefined} />
      </div>
    );
  }

  return (
    <div
      className={cn("grid gap-2", className)}
      data-invalid={message ? true : undefined}
      onPaste={(event) => {
        if (pasteAnywhere) return; // handled by the page listener
        const file = [...event.clipboardData.files].find((f) => f.type.startsWith("image/"));
        if (!file) return;
        event.preventDefault();
        void pick(file);
      }}
    >
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="flex flex-wrap items-center gap-3">
        <div
          {...drop}
          className={cn(
            "flex h-24 shrink-0 items-center justify-center overflow-hidden rounded-lg transition-colors duration-200",
            square || backdrops ? "w-24 rounded-xl" : "w-40",
            src || value ? "bg-background ring-1 ring-foreground/10" : "border-[1.5px] border-dashed border-sec-solid/60 bg-card",
            dragging && "border-sec-solid bg-sec-tint",
          )}
        >
          {busy ? (
            <LoaderCircle className="size-6 animate-spin text-muted-foreground" aria-label={t("uploading")} />
          ) : src && broken !== src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={src}
              alt=""
              // An image that failed before the page's JS loaded never fires onError: checked when it mounts.
              ref={(img) => {
                if (img?.complete && img.naturalWidth === 0) setBroken(src);
              }}
              onError={() => setBroken(src)}
              className={square ? "size-full object-cover" : "size-full object-contain p-2"}
            />
          ) : value ? (
            // A path the browser cannot show (the image server refused it): the path is still kept.
            <span className="flex flex-col items-center gap-1 px-2 text-center text-xs text-soft-foreground">
              <ImageOff className="size-6 text-muted-foreground" aria-hidden />
              {t("noPreview")}
            </span>
          ) : (
            <ImagePlus className="size-7 text-sec-solid" aria-hidden />
          )}
        </div>
        {backdrops && shown ? (
          <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-navy" title={t("onDark")}>
            {/* eslint-disable-next-line @next/next/no-img-element -- the same picture, on the dark sidebar colour. */}
            <img src={src} alt="" className="size-full object-contain p-2" />
          </div>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => input.current?.click()}
            className="h-10 gap-1.5 rounded-lg px-3"
          >
            <ImagePlus className="size-4" aria-hidden />
            {value ? t("change") : t("choose")}
          </Button>
          {value ? (
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => {
                setProblem(undefined);
                onChange("");
              }}
              className="h-10 gap-1.5 rounded-lg px-3 border-danger-line text-destructive hover:bg-danger-soft hover:text-destructive"
            >
              <Trash2 className="size-4" aria-hidden />
              {t("remove")}
            </Button>
          ) : null}
        </div>
      </div>
      <input
        ref={input}
        id={id}
        type="file"
        accept={UPLOAD_TYPES.join(",")}
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => {
          void pick(event.target.files?.[0]);
          event.target.value = ""; // the same file can be picked again after an error
        }}
      />
      {backdrops && shown ? <FieldDescription>{t("backdropsHint")}</FieldDescription> : null}
      {hint || dropHint ? (
        <FieldDescription>
          {hint ? `${hint} ` : ""}
          {dropHint ? t("dropHint") : null}
        </FieldDescription>
      ) : null}
      <FieldError errors={message ? [{ message }] : undefined} />
    </div>
  );
}
