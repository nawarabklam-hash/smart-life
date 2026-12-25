"use client";

import { useTranslations } from "next-intl";
import { CircleCheck } from "lucide-react";
import { useUploading } from "@/features/admin/uploads/hooks";
import { Button } from "@/components/admin/ui/button";
import { cn } from "@/lib/utils";

export type SaveStatus = { kind: "saved" | "error" | "info"; text: string } | undefined;

/**
 * The save bar of a long form (owner's design): sticks to the bottom of the screen and rises into
 * view while there are unsaved changes (or a message to show). "Undo" puts the saved values back;
 * the button shows a spinner while saving, and waits for a picture that is still uploading. `always`: shown even with nothing changed (a new item).
 */
export function SaveBar({
  dirty,
  busy,
  status: given,
  onUndo,
  submitLabel,
  idleText,
  always = false,
  pinned = false,
  className,
}: {
  dirty: boolean;
  busy: boolean;
  status: SaveStatus;
  onUndo?: () => void;
  submitLabel: string;
  /** Said while nothing is changed (e.g. what happens on create). */
  idleText?: string;
  always?: boolean;
  /** Shown at all times ("all saved" when clean), the button off until something changes. */
  pinned?: boolean;
  className?: string;
}) {
  const t = useTranslations("SaveBar");
  const uploading = useUploading();
  // Edited again after "saved": the bar says "unsaved".
  const shown = given?.kind === "saved" && dirty ? undefined : given;
  const status: SaveStatus = uploading && shown?.kind !== "error" ? { kind: "info", text: t("uploading") } : shown;
  const visible = always || pinned || dirty || Boolean(status) || busy;

  return (
    <div className={cn("sticky bottom-0 z-10", visible ? "animate-rise" : "pointer-events-none invisible h-0", className)} aria-hidden={!visible}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-line bg-card/95 px-4 py-3 shadow-sm backdrop-blur">
        <p
          role={status?.kind === "error" ? "alert" : "status"}
          className={cn(
            "flex min-w-0 flex-1 basis-48 items-center gap-2 text-sm",
            status?.kind === "error"
              ? "text-destructive"
              : status?.kind === "saved"
                ? "font-medium text-success"
                : dirty
                  ? "font-medium text-warning"
                  : "text-soft-foreground",
          )}
        >
          {status ? (
            <>
              {status.kind === "saved" ? <CircleCheck className="size-4.5 shrink-0" aria-hidden /> : null}
              {status.text}
            </>
          ) : dirty ? (
            <>
              <span className="size-2 shrink-0 rounded-full bg-amber" aria-hidden />
              {t("unsaved")}
            </>
          ) : (
            (idleText ?? t("allSaved"))
          )}
        </p>
        <div className="flex gap-2">
          {dirty && onUndo ? (
            <Button type="button" variant="ghost" className="h-10 rounded-lg px-4" disabled={busy} onClick={onUndo}>
              {t("undo")}
            </Button>
          ) : null}
          <Button type="submit" loading={busy} disabled={(!dirty && !always) || uploading} className="h-10 rounded-lg px-6">
            {submitLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
