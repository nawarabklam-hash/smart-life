"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { Ban, Check, CircleAlert, FileX, LoaderCircle, MoveLeft, Undo2 } from "lucide-react";
import { Button } from "@/components/admin/ui/button";
import { Checkbox } from "@/components/admin/ui/checkbox";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/admin/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/admin/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/admin/ui/radio-group";
import { Textarea } from "@/components/admin/ui/textarea";
import { ApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import { useOrderAction, type OrderAction } from "../hooks";
import {
  cancelSchema,
  orderStatuses,
  reasonSchema,
  type AdminOrderDetail,
  type AdvanceTarget,
  type CancelInput,
  type OrderStatus,
  type ReasonInput,
} from "../schemas";

type ActionOrder = Pick<AdminOrderDetail, "id" | "number" | "status" | "available_actions" | "advance_to" | "revert_to">;
type DialogName = "confirm" | "reject" | "advance" | "revert" | "cancel";

const advanceTargets = ["PREPARING", "OUT_FOR_DELIVERY", "DELIVERED"] as const satisfies readonly AdvanceTarget[];
const isAdvanceTarget = (status: string): status is AdvanceTarget => (advanceTargets as readonly string[]).includes(status);
const isKnownStatus = (status: string): status is OrderStatus => (orderStatuses as readonly string[]).includes(status);

/** 44px tall buttons: easy to tap on the phone (SRS §6). */
const actionButton = "h-11 rounded-lg px-4 text-[0.9375rem]";

/**
 * The order's action buttons (SRS §6.4 header, §5.5 rules). Only what the server lists in
 * `available_actions` is shown. Every action asks first in a dialog; after it succeeds the page is
 * refreshed from the server, so status, timeline and buttons always match the database.
 *
 * Errors: a 422 shows under its field. 409 CONFIRMATION_REQUIRED (a skipped step the dialog did not
 * warn about) stays in the advance dialog and asks again. Any other 409 (someone changed the order first), 401, 403 and 404 close
 * the dialog, show the server's message above the buttons and reload the page. Anything else
 * (network, 5xx, 429) stays in the dialog so the user can try again.
 */
export function OrderActions({ order }: { order: ActionOrder }) {
  const t = useTranslations("Order.actions");
  const tStatus = useTranslations("Orders.status");
  const router = useRouter();
  const action = useOrderAction(order.id);
  const [open, setOpen] = useState<DialogName | null>(null);
  // Bumped on every open: the dialogs remount, so they never keep a reason or a choice from before.
  const [session, setSession] = useState(0);
  const [dialogError, setDialogError] = useState<string | undefined>();
  const [notice, setNotice] = useState<string | undefined>();
  const [shortage, setShortage] = useState<Shortage | undefined>();
  const [refreshing, startRefresh] = useTransition();

  const can = (name: AdminOrderDetail["available_actions"][number]) => order.available_actions.includes(name);
  const targets = (order.advance_to ?? []).filter(isAdvanceTarget);
  const canAdvance = can("advance") && targets.length > 0;
  const fromReceipt = order.status === "PENDING_RECEIPT_REVIEW";
  // One step back after a wrong advance (AUDIT1): owner only, the server sends the target.
  const revertTo = can("revert") ? order.revert_to : null;

  if (!can("confirm") && !can("reject_receipt") && !canAdvance && !revertTo && !can("cancel")) return null;

  function openDialog(name: DialogName) {
    setDialogError(undefined);
    setNotice(undefined);
    setShortage(undefined);
    setSession((n) => n + 1);
    setOpen(name);
  }

  /**
   * Runs one action. `onFieldError` receives a 422 message for a field the form shows.
   * `onConfirmRequired` receives a 409 CONFIRMATION_REQUIRED's `details.skipped`.
   */
  function run(
    request: OrderAction,
    onFieldError?: (field: string, message: string) => boolean,
    onConfirmRequired?: (skipped: string[], message: string) => void,
  ) {
    setDialogError(undefined);
    action.mutate(request, {
      // Keep the dialog (and its spinner) until the refreshed page has arrived.
      onSuccess: () => startRefresh(() => {
        setOpen(null);
        router.refresh();
      }),
      onError: (error) => {
        const apiError = error instanceof ApiError ? error : new ApiError(0, null);
        for (const [field, messages] of Object.entries(apiError.fieldErrors)) {
          if (messages[0] && onFieldError?.(field, messages[0])) return;
        }
        const message = apiError.message || t("error");
        if (apiError.code === "CONFIRMATION_REQUIRED" && onConfirmRequired) {
          const skipped = apiError.details.skipped;
          onConfirmRequired(Array.isArray(skipped) ? skipped.filter((s): s is string => typeof s === "string") : [], message);
          return;
        }
        // Not enough stock to confirm (REQ11): nothing changed; the page lists what is short.
        if (apiError.code === "OUT_OF_STOCK") {
          setShortage({ message, items: shortItems(apiError.details.items) });
          setOpen(null);
          return;
        }
        if ([401, 403, 404, 409].includes(apiError.status)) {
          setNotice(message);
          startRefresh(() => {
            setOpen(null);
            router.refresh();
          });
          return;
        }
        setDialogError(message);
      },
    });
  }

  const busy = action.isPending || refreshing;
  const dialogProps = (name: DialogName) => ({
    open: open === name,
    onOpenChange: (next: boolean) => {
      if (!busy) setOpen(next ? name : null);
    },
  });

  return (
    <div className="space-y-3">
      {shortage ? (
        <div role="alert" className="rounded-lg bg-danger-soft px-3 py-2.5 text-sm/6 text-danger">
          <p className="flex items-start gap-2 font-medium">
            <CircleAlert className="mt-0.5 size-4.5 shrink-0" aria-hidden />
            <span>{shortage.message}</span>
          </p>
          {shortage.items.length ? (
            <ul className="mt-1.5 grid gap-1 ps-6.5">
              {shortage.items.map((item, index) => (
                <li key={item.order_item_id ?? index}>
                  <span className="font-semibold">{item.product_name}</span>
                  {" — "}
                  {t("shortage", { qty: item.qty, left: item.stock_qty })}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      {notice ? (
        <p role="alert" className="flex items-start gap-2 rounded-lg bg-warning-soft px-3 py-2.5 text-sm/6 font-medium text-warning">
          <CircleAlert className="mt-0.5 size-4.5 shrink-0" aria-hidden />
          <span>{notice}</span>
        </p>
      ) : null}

      <div role="group" aria-label={t("label")} className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {can("confirm") ? (
          <Button className={cn(actionButton, "col-span-2")} onClick={() => openDialog("confirm")}>
            <Check className="size-4.5" aria-hidden />
            {fromReceipt ? t("confirmReceipt") : t("confirm")}
          </Button>
        ) : null}
        {canAdvance ? (
          <Button
            variant={can("confirm") ? "outline" : "default"}
            className={cn(actionButton, "col-span-2")}
            onClick={() => openDialog("advance")}
          >
            <MoveLeft className="size-4.5" aria-hidden />
            {t("advance")}
          </Button>
        ) : null}
        {revertTo ? (
          <Button variant="outline" className={cn(actionButton, "col-span-2")} onClick={() => openDialog("revert")}>
            <Undo2 className="size-4.5" aria-hidden />
            {t("revert", { status: tStatus(revertTo) })}
          </Button>
        ) : null}
        {can("reject_receipt") ? (
          <Button variant="outline" className={actionButton} onClick={() => openDialog("reject")}>
            <FileX className="size-4.5" aria-hidden />
            {t("rejectReceipt")}
          </Button>
        ) : null}
        {can("cancel") ? (
          <Button
            variant="destructive"
            className={cn(actionButton, !can("reject_receipt") && "col-span-2")}
            onClick={() => openDialog("cancel")}
          >
            <Ban className="size-4.5" aria-hidden />
            {t("cancel")}
          </Button>
        ) : null}
      </div>

      {can("confirm") ? (
        <Dialog {...dialogProps("confirm")}>
          <ActionDialog
            key={session}
            title={t("confirmTitle", { number: order.number })}
            description={fromReceipt ? t("confirmReceiptText") : t("confirmText")}
            submitLabel={fromReceipt ? t("confirmReceipt") : t("confirm")}
            busy={busy}
            error={dialogError}
            onSubmit={() => run({ type: "confirm" })}
          />
        </Dialog>
      ) : null}

      {can("reject_receipt") ? (
        <Dialog {...dialogProps("reject")}>
          <RejectDialog key={session} number={order.number} busy={busy} error={dialogError} run={run} />
        </Dialog>
      ) : null}

      {canAdvance ? (
        <Dialog {...dialogProps("advance")}>
          <AdvanceDialog key={session} number={order.number} targets={targets} busy={busy} error={dialogError} run={run} />
        </Dialog>
      ) : null}

      {revertTo ? (
        <Dialog {...dialogProps("revert")}>
          <RevertDialog
            key={session}
            number={order.number}
            status={tStatus(revertTo)}
            busy={busy}
            error={dialogError}
            run={run}
          />
        </Dialog>
      ) : null}

      {can("cancel") ? (
        <Dialog {...dialogProps("cancel")}>
          <CancelDialog
            key={session}
            number={order.number}
            canBlock={can("block_customer")}
            busy={busy}
            error={dialogError}
            run={run}
          />
        </Dialog>
      ) : null}
    </div>
  );
}

type Run = (
  request: OrderAction,
  onFieldError?: (field: string, message: string) => boolean,
  onConfirmRequired?: (skipped: string[], message: string) => void,
) => void;
type DialogState = { busy: boolean; error: string | undefined };

/** One short line of a 409 OUT_OF_STOCK (details.items, REQ11). */
type ShortItem = { order_item_id?: number; product_name: string; qty: number; stock_qty: number };
type Shortage = { message: string; items: ShortItem[] };

/** details.items as sent, keeping only well-formed entries (details is untyped in the contract). */
function shortItems(value: unknown): ShortItem[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry: unknown) => {
    if (typeof entry !== "object" || entry === null) return [];
    const item = entry as Record<string, unknown>;
    if (typeof item.product_name !== "string" || typeof item.qty !== "number" || typeof item.stock_qty !== "number") return [];
    return [{ order_item_id: typeof item.order_item_id === "number" ? item.order_item_id : undefined, product_name: item.product_name, qty: item.qty, stock_qty: item.stock_qty }];
  });
}

/** The frame every action dialog shares: title, text, fields, an error line and two buttons. */
function ActionDialog({
  title,
  description,
  submitLabel,
  destructive,
  busy,
  error,
  onSubmit,
  children,
}: DialogState & {
  title: string;
  description: string;
  submitLabel: string;
  destructive?: boolean;
  onSubmit: () => void;
  children?: ReactNode;
}) {
  const t = useTranslations("Order.actions");

  return (
    <DialogContent className="gap-5 sm:max-w-md" showCloseButton={false}>
      <form
        noValidate
        className="grid gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (!busy) onSubmit();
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
          <DialogClose render={<Button type="button" variant="outline" className={actionButton} disabled={busy} />}>
            {t("back")}
          </DialogClose>
          <Button
            type="submit"
            variant={destructive ? "destructive" : "default"}
            className={cn(actionButton, destructive && "bg-destructive text-primary-foreground hover:bg-destructive/90")}
            disabled={busy}
          >
            {busy ? <LoaderCircle className="size-4.5 animate-spin" aria-hidden /> : null}
            {busy ? t("saving") : submitLabel}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

/** Messages from zod are keys under Order.form; server messages are already translated. */
function useFieldMessage() {
  const t = useTranslations("Order.form");
  return (error: { type?: string; message?: string } | undefined) => {
    if (!error?.message) return undefined;
    return [{ message: error.type === "server" ? error.message : t(error.message as Parameters<typeof t>[0]) }];
  };
}

function ReasonField({
  id,
  label,
  error,
  ...props
}: React.ComponentProps<typeof Textarea> & { id: string; label: string; error: Array<{ message: string }> | undefined }) {
  const t = useTranslations("Order.form");
  return (
    <Field data-invalid={!!error}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Textarea placeholder={t("reasonPlaceholder")} id={id} rows={3} maxLength={1000} className="min-h-24 text-base md:text-base" aria-invalid={!!error} {...props} />
      <FieldError errors={error} />
    </Field>
  );
}

function RejectDialog({ number, busy, error, run }: DialogState & { number: string; run: Run }) {
  const t = useTranslations("Order.actions");
  const fieldMessage = useFieldMessage();
  const form = useForm<ReasonInput>({ resolver: zodResolver(reasonSchema), defaultValues: { reason: "" } });

  const submit = form.handleSubmit(({ reason }) =>
    run({ type: "reject_receipt", reason }, (field, message) => {
      if (field !== "reason") return false;
      form.setError("reason", { type: "server", message });
      return true;
    }),
  );

  return (
    <ActionDialog
      title={t("rejectTitle", { number })}
      description={t("rejectText")}
      submitLabel={t("rejectReceipt")}
      destructive
      busy={busy}
      error={error}
      onSubmit={() => void submit()}
    >
      <ReasonField id="reject-reason" label={t("reason")} error={fieldMessage(form.formState.errors.reason)} autoFocus {...form.register("reason")} />
    </ActionDialog>
  );
}

function AdvanceDialog({
  number,
  targets,
  busy,
  error,
  run,
}: DialogState & { number: string; targets: AdvanceTarget[]; run: Run }) {
  const t = useTranslations("Order.actions");
  const tStatus = useTranslations("Orders.status");
  const [to, setTo] = useState<AdvanceTarget>(targets[0]);
  // Set when the server answers 409 CONFIRMATION_REQUIRED: its own list of skipped steps.
  const [serverSkipped, setServerSkipped] = useState<string[] | null>(null);

  // advance_to lists the next statuses in lifecycle order, so the ones before the choice are skipped.
  // Jumping over a step sends the customer emails that cannot be taken back: warn, then send confirm.
  const skipped = serverSkipped ?? targets.slice(0, targets.indexOf(to));
  const skipping = skipped.length > 0;
  const statusName = (status: string) => (isKnownStatus(status) ? tStatus(status) : status);

  return (
    <ActionDialog
      title={t("advanceTitle", { number })}
      description={t("advanceText")}
      submitLabel={skipping ? t("advanceSkipSubmit") : t("advanceSubmit")}
      busy={busy}
      error={error}
      onSubmit={() =>
        run({ type: "advance", to, confirm: skipping }, undefined, (fromServer) => setServerSkipped(fromServer))
      }
    >
      <RadioGroup
        value={to}
        onValueChange={(value) => {
          if (typeof value === "string" && isAdvanceTarget(value)) {
            setTo(value);
            setServerSkipped(null);
          }
        }}
        aria-label={t("advanceTitle", { number })}
        className="gap-2"
      >
        {targets.map((target) => (
          <label
            key={target}
            className="flex h-12 cursor-pointer items-center gap-3 rounded-lg px-3 text-base ring-1 ring-foreground/10 has-data-checked:bg-primary/5 has-data-checked:ring-primary"
          >
            <RadioGroupItem value={target} />
            {tStatus(target)}
          </label>
        ))}
      </RadioGroup>
      {skipping ? (
        <p role="alert" className="flex items-start gap-2 rounded-lg bg-warning-soft px-3 py-2.5 text-sm/6 font-medium text-warning">
          <CircleAlert className="mt-0.5 size-4.5 shrink-0" aria-hidden />
          <span>{t("skipWarning", { steps: skipped.map(statusName).join("، ") })}</span>
        </p>
      ) : null}
    </ActionDialog>
  );
}

function RevertDialog({ number, status, busy, error, run }: DialogState & { number: string; status: string; run: Run }) {
  const t = useTranslations("Order.actions");
  const fieldMessage = useFieldMessage();
  const form = useForm<ReasonInput>({ resolver: zodResolver(reasonSchema), defaultValues: { reason: "" } });

  const submit = form.handleSubmit(({ reason }) =>
    run({ type: "revert", reason }, (field, message) => {
      if (field !== "reason") return false;
      form.setError("reason", { type: "server", message });
      return true;
    }),
  );

  return (
    <ActionDialog
      title={t("revertTitle", { number, status })}
      description={t("revertText")}
      submitLabel={t("revertSubmit")}
      busy={busy}
      error={error}
      onSubmit={() => void submit()}
    >
      <ReasonField id="revert-reason" label={t("reason")} error={fieldMessage(form.formState.errors.reason)} autoFocus {...form.register("reason")} />
    </ActionDialog>
  );
}

function CancelDialog({
  number,
  canBlock,
  busy,
  error,
  run,
}: DialogState & { number: string; canBlock: boolean; run: Run }) {
  const t = useTranslations("Order.actions");
  const fieldMessage = useFieldMessage();
  const form = useForm<CancelInput>({
    resolver: zodResolver(cancelSchema),
    defaultValues: { reason: "", fraud: false, block: false },
  });
  const fraud = useWatch({ control: form.control, name: "fraud" });
  const block = useWatch({ control: form.control, name: "block" });

  const submit = form.handleSubmit((values) =>
    run(
      // "Block too" only goes with a fraud cancel, and only when the server offers it (SRS §5.5).
      { type: "cancel", reason: values.reason, fraud: values.fraud, block: canBlock && values.fraud && values.block },
      (field, message) => {
        if (field !== "reason") return false;
        form.setError("reason", { type: "server", message });
        return true;
      },
    ),
  );

  return (
    <ActionDialog
      title={t("cancelTitle", { number })}
      description={t("cancelText")}
      submitLabel={t("cancel")}
      destructive
      busy={busy}
      error={error}
      onSubmit={() => void submit()}
    >
      <ReasonField id="cancel-reason" label={t("reason")} error={fieldMessage(form.formState.errors.reason)} autoFocus {...form.register("reason")} />
      <div className="grid gap-3">
        <CheckRow
          label={t("fraud")}
          hint={t("fraudHint")}
          checked={fraud}
          onChange={(checked) => {
            form.setValue("fraud", checked);
            if (!checked) form.setValue("block", false);
          }}
        />
        {canBlock && fraud ? (
          <CheckRow
            label={t("block")}
            hint={t("blockHint")}
            checked={block}
            onChange={(checked) => form.setValue("block", checked)}
          />
        ) : null}
      </div>
    </ActionDialog>
  );
}

function CheckRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label
      className="flex cursor-pointer items-start gap-3 rounded-lg p-3 ring-1 ring-foreground/10 has-data-checked:bg-destructive/5 has-data-checked:ring-destructive/40"
    >
      <Checkbox checked={checked} onCheckedChange={(value) => onChange(value === true)} className="mt-0.5 size-5" />
      <span className="grid gap-0.5">
        <span className="text-[0.9375rem] font-medium">{label}</span>
        <span className="text-sm text-soft-foreground">{hint}</span>
      </span>
    </label>
  );
}
