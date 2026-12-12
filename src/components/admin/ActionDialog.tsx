"use client";

import { useId, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { LoaderCircle } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/admin/ui/button";
import { DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/admin/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/admin/ui/field";
import { Textarea } from "@/components/admin/ui/textarea";
import { cn } from "@/lib/utils";

/** What every action dialog shows while it sends, and the error the server sent back. */
export type ActionDialogState = { busy: boolean; error: string | undefined };

/** Puts a server 422 message under its field; false when the field is not in the dialog. */
export type SetFieldError = (field: string, message: string) => boolean;

/**
 * The body of a confirm dialog for an admin action (block, reject, suspend...): title, text, the
 * fields as children, the server's error, and "back" + the action button. Put it inside a <Dialog>.
 * Its own form, stopped from bubbling: dialogs sit in a portal, but React still bubbles the submit
 * through the component tree to any form around the trigger.
 */
export function ActionDialog({
  title,
  description,
  submitLabel,
  destructive,
  canSubmit = true,
  busy,
  error,
  onSubmit,
  children,
}: ActionDialogState & {
  title: string;
  description: string;
  submitLabel: string;
  destructive?: boolean;
  /** False when there is nothing to send: only "back" shows. */
  canSubmit?: boolean;
  onSubmit: () => void;
  children?: ReactNode;
}) {
  const t = useTranslations("ActionDialog");

  return (
    <DialogContent className="max-h-[calc(100dvh-2rem)] gap-5 overflow-y-auto sm:max-w-md" showCloseButton={false}>
      <form
        noValidate
        className="grid gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          if (!busy && canSubmit) onSubmit();
        }}
      >
        <DialogHeader>
          <DialogTitle className="text-lg/7 font-semibold">{title}</DialogTitle>
          <DialogDescription className="text-sm/6 text-soft-foreground">{description}</DialogDescription>
        </DialogHeader>
        {children}
        {error ? (
          <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm/6 text-destructive">
            {error}
          </p>
        ) : null}
        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" className="h-11 rounded-lg px-4" disabled={busy} />}>
            {t("back")}
          </DialogClose>
          {canSubmit ? (
            <Button
              type="submit"
              variant={destructive ? "destructive" : "default"}
              className={cn(
                "h-11 gap-1.5 rounded-lg px-4",
                destructive && "bg-destructive text-primary-foreground hover:bg-destructive/90",
              )}
              disabled={busy}
            >
              {busy ? <LoaderCircle className="size-4.5 animate-spin" aria-hidden /> : null}
              {busy ? t("saving") : submitLabel}
            </Button>
          ) : null}
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

/** The contract's ReasonRequest: 1 to 1000 characters. Messages are keys under ActionDialog. */
const reasonSchema = z.object({ reason: z.string().trim().min(1, "reasonRequired").max(1000, "tooLong") });
type ReasonInput = z.infer<typeof reasonSchema>;

/**
 * An action with a required reason (block an account, reject or suspend a trader). The reason is
 * checked here and again by the server; a 422 on `reason` shows under the field.
 */
export function ReasonDialog({
  label,
  onSubmit,
  ...props
}: ActionDialogState & {
  title: string;
  description: string;
  submitLabel: string;
  destructive?: boolean;
  label: string;
  onSubmit: (reason: string, setFieldError: SetFieldError) => void;
}) {
  const t = useTranslations("ActionDialog");
  const id = useId();
  const form = useForm<ReasonInput>({ resolver: zodResolver(reasonSchema), defaultValues: { reason: "" } });
  const fieldError = form.formState.errors.reason;
  const errors = fieldError?.message
    ? [{ message: fieldError.type === "server" ? fieldError.message : t(fieldError.message as "reasonRequired" | "tooLong") }]
    : undefined;

  const submit = form.handleSubmit(({ reason }) =>
    onSubmit(reason, (field, message) => {
      if (field !== "reason") return false;
      form.setError("reason", { type: "server", message });
      return true;
    }),
  );

  return (
    <ActionDialog {...props} onSubmit={() => void submit()}>
      <Field data-invalid={!!errors}>
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        <Textarea
          placeholder={t("reasonPlaceholder")}
          id={id}
          rows={3}
          maxLength={1000}
          autoFocus
          className="min-h-24 text-base md:text-base"
          aria-invalid={!!errors}
          {...form.register("reason")}
        />
        <FieldError errors={errors} />
      </Field>
    </ActionDialog>
  );
}
