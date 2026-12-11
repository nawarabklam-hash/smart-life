"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { CircleCheck, LoaderCircle, type LucideIcon } from "lucide-react";
import { Button } from "@/components/admin/ui/button";
import { ApiError } from "@/lib/api/errors";

export type SaveStatus = { kind: "saved" } | { kind: "error"; text: string } | undefined;

/**
 * One settings group (SRS §6.12) as its own form: title, hint, fields, and a save button with the
 * result under it. `id` is the anchor the notifications link to (e.g. #exchange-rate).
 */
export function SettingsCard({
  id,
  title,
  hint,
  icon: Icon,
  busy,
  status,
  onSubmit,
  actions,
  children,
}: {
  id: string;
  title: string;
  hint: string;
  icon: LucideIcon;
  busy: boolean;
  status: SaveStatus;
  onSubmit: () => void;
  /** Extra buttons next to "save". */
  actions?: ReactNode;
  children: ReactNode;
}) {
  const t = useTranslations("Settings.common");

  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-20 rounded-xl p-4 ring-1 ring-foreground/10 sm:p-5">
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (!busy) onSubmit();
        }}
        className="grid gap-4"
      >
        <div>
          <h2 id={`${id}-title`} className="flex items-center gap-2 text-base font-semibold">
            <Icon className="size-5 text-primary" aria-hidden />
            {title}
          </h2>
          <p className="mt-0.5 text-sm text-soft-foreground">{hint}</p>
        </div>
        {children}
        {status ? (
          <p
            role={status.kind === "error" ? "alert" : "status"}
            className={
              status.kind === "error"
                ? "rounded-lg bg-destructive/10 px-3 py-2.5 text-sm/6 text-destructive"
                : "flex items-center gap-2 rounded-lg bg-success-soft px-3 py-2.5 text-sm/6 font-medium text-success"
            }
          >
            {status.kind === "saved" ? <CircleCheck className="size-4.5 shrink-0" aria-hidden /> : null}
            {status.kind === "saved" ? t("saved") : status.text}
          </p>
        ) : null}
        <div className="flex flex-wrap justify-end gap-2">
          {actions}
          <Button type="submit" disabled={busy} className="h-11 gap-1.5 rounded-lg px-5">
            {busy ? <LoaderCircle className="size-4.5 animate-spin" aria-hidden /> : null}
            {busy ? t("saving") : t("save")}
          </Button>
        </div>
      </form>
    </section>
  );
}

/**
 * A failed save: each 422 message goes under its field through `place` (which returns false for a
 * field the form does not have), and anything left becomes the card's error line.
 */
export function failureStatus(failure: unknown, fallback: string, place: (field: string, message: string) => boolean): SaveStatus {
  const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
  const fields = Object.entries(apiError.fieldErrors);
  const placed = fields.filter(([field, messages]) => messages[0] !== undefined && place(field, messages[0]));
  if (fields.length > 0 && placed.length === fields.length) return undefined;
  return { kind: "error", text: apiError.message || fallback };
}

/** zod messages are keys under Settings.error; server messages are already translated. */
export function useFieldMessage() {
  const t = useTranslations("Settings.error");
  return (error: { type?: string; message?: string } | undefined) => {
    if (!error?.message) return undefined;
    return [{ message: error.type === "server" ? error.message : t(error.message as Parameters<typeof t>[0]) }];
  };
}
