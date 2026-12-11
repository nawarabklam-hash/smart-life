"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ImageOff, ImagePlus, LoaderCircle, Trash2 } from "lucide-react";
import { Button } from "@/components/admin/ui/button";
import { FieldDescription, FieldError, FieldLabel } from "@/components/admin/ui/field";
import { ApiError } from "@/lib/api/errors";
import type { components } from "@/lib/api/schema";
import { cn } from "@/lib/utils";
import { UPLOAD_MAX_BYTES, UPLOAD_TYPES, useUploadImage, type UploadPurpose } from "../hooks";

type Image = components["schemas"]["Image"];

/**
 * One optional image for a form (brand logo, category image...). Picking a file uploads it at once
 * (POST /admin/uploads) and hands its `path` to the form, which sends it with the other fields on save.
 * The picked file shows from the device straight away; the saved one shows from the server.
 * "Remove" empties the path (sent as null on save).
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
}: {
  purpose: UploadPurpose;
  label: string;
  hint?: string;
  /** The image the server has now, shown while `value` is still its path. */
  saved?: { path: string; image: Image } | null;
  /** The path the form will send: "" for none. */
  value: string;
  onChange: (path: string) => void;
  /** A server error for the form field (422). */
  error?: string;
  className?: string;
}) {
  const t = useTranslations("ImageField");
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const upload = useUploadImage(purpose);
  const [preview, setPreview] = useState<{ path: string; url: string } | undefined>();
  const [problem, setProblem] = useState<string | undefined>();
  const [broken, setBroken] = useState<string | undefined>();

  // The device preview is a blob URL: freed when it is replaced or the form goes away.
  useEffect(() => {
    if (!preview) return;
    const url = preview.url;
    return () => URL.revokeObjectURL(url);
  }, [preview]);

  const src =
    preview && preview.path === value ? preview.url : saved && saved.path === value ? saved.image.md : undefined;

  function pick(file: File | undefined) {
    if (!file) return;
    setProblem(undefined);
    if (!(UPLOAD_TYPES as readonly string[]).includes(file.type)) return setProblem(t("type"));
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

  const message = problem ?? error;

  return (
    <div className={cn("grid gap-2", className)} data-invalid={message ? true : undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex h-24 w-40 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-background ring-1 ring-foreground/10">
          {upload.isPending ? (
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
              className="size-full object-contain p-2"
            />
          ) : value ? (
            // A path the browser cannot show (the image server refused it): the path is still kept.
            <span className="flex flex-col items-center gap-1 px-2 text-center text-xs text-soft-foreground">
              <ImageOff className="size-6 text-muted-foreground" aria-hidden />
              {t("noPreview")}
            </span>
          ) : (
            <ImagePlus className="size-7 text-muted-foreground" aria-hidden />
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={upload.isPending}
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
              disabled={upload.isPending}
              onClick={() => {
                setProblem(undefined);
                onChange("");
              }}
              className="h-10 gap-1.5 rounded-lg px-3 text-destructive hover:text-destructive"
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
          pick(event.target.files?.[0]);
          event.target.value = ""; // the same file can be picked again after an error
        }}
      />
      {hint ? <FieldDescription>{hint}</FieldDescription> : null}
      <FieldError errors={message ? [{ message }] : undefined} />
    </div>
  );
}
