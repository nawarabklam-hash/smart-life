"use client";

import { useEffect, useId, useRef, useState, type DragEvent } from "react";
import { useTranslations } from "next-intl";
import { ImageOff, ImagePlus, LoaderCircle, Trash2 } from "lucide-react";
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
      <FieldDescription>
        {hint ? `${hint} ` : ""}
        {t("dropHint")}
      </FieldDescription>
      <FieldError errors={message ? [{ message }] : undefined} />
    </div>
  );
}
