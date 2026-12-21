"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { buttonStyles } from "@/components/ui/button-styles";
import { Dialog } from "@/components/ui/Dialog";
import { TextAreaField } from "@/components/ui/Field";
import { isApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import { useCancelOrder } from "../hooks";
import { cancelSchema, type CancelValues } from "../schemas";

/** Ready reasons above the field (owner, 2026-12-21); "other" clears the field for the customer's own words. */
const REASONS = ["mistake", "change", "betterPrice", "late", "other"] as const;

/** "Cancel the order": a red outlined button (only when the server allows it, `can_cancel`). */
export function CancelOrderButton({ number }: { number: string }) {
  const t = useTranslations("Orders.cancel");
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={buttonStyles({ variant: "secondary", className: "flex-1 border-[1.5px] border-danger bg-transparent text-danger hover:bg-danger-soft" })}
      >
        {t("button")}
      </button>
      <Dialog open={open} onOpenChange={setOpen} title={t("title")} description={t("text")}>
        {/* A fresh form each time it opens. */}
        {open ? <CancelForm number={number} onDone={() => setOpen(false)} /> : null}
      </Dialog>
    </>
  );
}

/**
 * The reason (contract cancelMyOrder: required, free text up to 1000). A ready reason writes its
 * words into the field, which the customer may still change; only the field's text is sent.
 */
function CancelForm({ number, onDone }: { number: string; onDone: () => void }) {
  const t = useTranslations("Orders.cancel");
  const cancel = useCancelOrder(number);
  const [picked, setPicked] = useState<(typeof REASONS)[number] | null>(null);
  const form = useForm<CancelValues>({ resolver: zodResolver(cancelSchema), defaultValues: { reason: "" } });
  const reason = useWatch({ control: form.control, name: "reason" });
  const fieldId = `cancel-reason-${number}`;

  const choose = (key: (typeof REASONS)[number]) => {
    setPicked(key);
    form.setValue("reason", key === "other" ? "" : t(`reasons.${key}`), { shouldValidate: false });
    form.clearErrors("reason");
    if (key === "other") form.setFocus("reason");
  };

  const onSubmit = form.handleSubmit((values) =>
    cancel.mutate(values.reason, {
      onSuccess: onDone,
      onError: (error) => {
        const message = isApiError(error) ? error.fieldErrors.reason?.[0] : undefined;
        if (message) form.setError("reason", { type: "server", message });
      },
    }),
  );

  const error = form.formState.errors.reason;
  const fieldMessage = error ? (error.type === "server" ? error.message : t(error.message as "reasonRequired" | "reasonTooLong")) : undefined;
  const apiError = isApiError(cancel.error) && !cancel.error.fieldErrors.reason ? cancel.error : null;
  const empty = !reason?.trim();

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <div role="group" aria-label={t("reasonsLabel")} className="flex flex-wrap gap-2">
        {REASONS.map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={picked === key}
            onClick={() => choose(key)}
            className={cn(
              "min-h-9 rounded-full border px-3 text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
              picked === key ? "border-primary bg-brand-soft text-primary-on-soft" : "border-border bg-surface text-fg hover:bg-surface-muted",
            )}
          >
            {t(`reasons.${key}`)}
          </button>
        ))}
      </div>
      <TextAreaField id={fieldId} label={t("reason")} maxLength={1000} rows={3} error={fieldMessage} {...form.register("reason")} />
      {apiError ? (
        <p role="alert" className="text-sm text-danger">
          {apiError.status === 429 ? t("throttled") : apiError.message || t("failed")}
        </p>
      ) : null}
      <div className="flex gap-3">
        <button
          type="submit"
          disabled={empty || cancel.isPending}
          className={buttonStyles({
            // Red in both modes (the dark --danger is for text). Off: grey, like "Place order" (owner, 2026-12-21).
            className: cn(
              "flex-1 bg-sale text-on-sale hover:bg-sale",
              empty && "cursor-not-allowed bg-disabled text-on-disabled hover:bg-disabled disabled:pointer-events-auto disabled:opacity-100",
              cancel.isPending && "disabled:opacity-100",
            ),
          })}
        >
          {cancel.isPending ? <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> : null}
          {t("confirm")}
        </button>
        <button type="button" onClick={onDone} className={buttonStyles({ variant: "secondary", className: "flex-1" })}>
          {t("back")}
        </button>
      </div>
    </form>
  );
}
