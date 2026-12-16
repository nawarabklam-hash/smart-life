"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { LoaderCircle, Trash2 } from "lucide-react";
import { CheckRow, formInputClass } from "@/components/admin/FormParts";
import { Button } from "@/components/admin/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/admin/ui/dialog";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/admin/ui/field";
import { Input } from "@/components/admin/ui/input";
import { ApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import { useDeleteOptionValue, useSaveOptionValue } from "../hooks";
import {
  emptyValueForm,
  isValueFormField,
  valueFormSchema,
  valueFormToInput,
  valueToForm,
  type AdminOptionType,
  type AdminOptionValue,
  type ValueForm as FormValues,
  type ValueFormField,
} from "../schemas";

const validHex = /^#[0-9A-Fa-f]{6}$/;

/**
 * Add or edit one value of a type (SRS §6.6), in a dialog over the type's page. A colour type needs a
 * colour for each value. The owner may delete an unused value here; a value in use is hidden instead
 * (the server answers 409 IN_USE otherwise). After a save or delete the page is refreshed.
 */
export function ValueDialog({
  type,
  value,
  open,
  onOpenChange,
  canDelete,
}: {
  type: AdminOptionType;
  /** Undefined: a new value. */
  value: AdminOptionValue | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canDelete: boolean;
}) {
  const t = useTranslations("OptionTypes.value");
  const [busy, setBusy] = useState(false);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!busy) onOpenChange(next);
      }}
    >
      <DialogContent className="max-h-[90dvh] gap-5 overflow-y-auto sm:max-w-md" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle className="text-lg/7 font-semibold">
            {value ? t("editTitle", { name: value.label || (value.name_ar ?? "") }) : t("newTitle", { type: type.name_ar ?? "" })}
          </DialogTitle>
          <DialogDescription className="sr-only">{type.name_ar}</DialogDescription>
        </DialogHeader>
        {/* Keyed so each open starts from the value's saved state. */}
        <ValueFormBody
          key={value?.id ?? "new"}
          type={type}
          value={value}
          canDelete={canDelete}
          onBusy={setBusy}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function ValueFormBody({
  type,
  value,
  canDelete,
  onBusy,
  onDone,
}: {
  type: AdminOptionType;
  value: AdminOptionValue | undefined;
  canDelete: boolean;
  onBusy: (busy: boolean) => void;
  onDone: () => void;
}) {
  const t = useTranslations("OptionTypes.value");
  const tDelete = useTranslations("OptionTypes.delete");
  const router = useRouter();
  const ids = useId();
  const swatch = type.display === "swatch";
  // REQ13 4: with a unit the value is a number (the server builds "128GB"); the English name is ignored.
  const numeric = !!type.unit;
  const save = useSaveOptionValue(type.id, value?.id);
  const remove = useDeleteOptionValue(type.id, value?.id ?? 0);
  const [serverMessage, setServerMessage] = useState<string | undefined>();
  const [confirming, setConfirming] = useState(false);
  const [refreshing, startRefresh] = useTransition();

  const initial = value ? valueToForm(value) : emptyValueForm;
  const form = useForm<FormValues>({ resolver: zodResolver(valueFormSchema(swatch)), defaultValues: initial });
  const busy = save.isPending || remove.isPending || refreshing;
  const inUse = (value?.products_count ?? 0) > 0;

  const message = (field: ValueFormField) => {
    const error = form.formState.errors[field];
    if (!error?.message) return undefined;
    return [{ message: error.type === "server" ? error.message : t(`error.${error.message}` as Parameters<typeof t>[0]) }];
  };
  const id = (field: ValueFormField) => `${ids}-${field}`;

  function finish() {
    startRefresh(() => {
      router.refresh();
      onDone();
    });
  }

  function fail(failure: Error, placeFields: boolean) {
    onBusy(false);
    const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
    if (placeFields) {
      let placed = false;
      for (const [field, messages] of Object.entries(apiError.fieldErrors)) {
        if (isValueFormField(field) && messages[0]) {
          form.setError(field, { type: "server", message: messages[0] }, { shouldFocus: !placed });
          placed = true;
        }
      }
      if (placed) return;
    }
    setServerMessage(apiError.message || t("error.generic"));
    if (apiError.status === 401 || apiError.status === 404) startRefresh(() => router.refresh());
  }

  const submit = form.handleSubmit((values) => {
    setServerMessage(undefined);
    const fields = (Object.keys(values) as ValueFormField[]).filter((key) => !value || values[key] !== initial[key]);
    if (value && fields.length === 0) {
      onDone();
      return;
    }
    onBusy(true);
    save.mutate(valueFormToInput(values, fields, swatch), {
      onSuccess: () => {
        onBusy(false);
        finish();
      },
      onError: (failure) => fail(failure, true),
    });
  });

  function confirmDelete() {
    setServerMessage(undefined);
    onBusy(true);
    remove.mutate(undefined, {
      onSuccess: () => {
        onBusy(false);
        finish();
      },
      onError: (failure) => fail(failure, false),
    });
  }

  const text = (field: "name_ar" | "name_en", ltr = false) => (
    <Field data-invalid={!!message(field)}>
      <FieldLabel htmlFor={id(field)}>{numeric && field === "name_ar" ? t("number", { unit: type.unit ?? "" }) : t(field)}</FieldLabel>
      <Input
        placeholder={numeric && field === "name_ar" ? t("placeholder.number") : t(`placeholder.${field}` as Parameters<typeof t>[0])}
        id={id(field)}
        inputMode={numeric && field === "name_ar" ? "decimal" : undefined}
        dir={ltr || (numeric && field === "name_ar") ? "ltr" : undefined}
        autoComplete="off"
        maxLength={60}
        className={formInputClass}
        aria-invalid={!!message(field)}
        {...form.register(field)}
      />
      <FieldError errors={message(field)} />
    </Field>
  );

  if (confirming && value) {
    return (
      <>
        <p className="text-sm/6 text-soft-foreground">
          <span className="block font-semibold text-foreground">{tDelete("title", { name: value.label || (value.name_ar ?? "") })}</span>
          {tDelete("valueText")}
        </p>
        {serverMessage ? (
          <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm/6 text-destructive">
            {serverMessage}
          </p>
        ) : null}
        <DialogFooter>
          <Button type="button" variant="outline" className="h-11 rounded-lg px-4" disabled={busy} onClick={() => setConfirming(false)}>
            {tDelete("back")}
          </Button>
          <Button
            type="button"
            variant="destructive"
            className="h-11 rounded-lg bg-destructive px-4 text-primary-foreground hover:bg-destructive/90"
            disabled={busy}
            onClick={confirmDelete}
          >
            {busy ? <LoaderCircle className="size-4.5 animate-spin" aria-hidden /> : null}
            {busy ? tDelete("deleting") : tDelete("confirm")}
          </Button>
        </DialogFooter>
      </>
    );
  }

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="grid gap-4">
      {value?.needs_fix ? (
        <p className="rounded-lg bg-warning-soft px-3 py-2.5 text-sm/6 font-medium text-warning">{t("needsFix", { unit: type.unit ?? "" })}</p>
      ) : null}
      {text("name_ar")}
      {numeric ? null : text("name_en", true)}

      {swatch ? (
        <Field data-invalid={!!message("color_hex")}>
          <FieldLabel htmlFor={id("color_hex")}>{t("color_hex")}</FieldLabel>
          <Controller
            control={form.control}
            name="color_hex"
            render={({ field }) => (
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label={t("colorPick")}
                  value={validHex.test(field.value) ? field.value.toLowerCase() : "#000000"}
                  onChange={(event) => field.onChange(event.target.value.toUpperCase())}
                  className="h-11 w-14 shrink-0 cursor-pointer rounded-lg border bg-card p-1"
                />
                <Input
                  id={id("color_hex")}
                  name={field.name}
                  dir="ltr"
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  maxLength={7}
                  placeholder="#000000"
                  className={cn(formInputClass, "font-mono")}
                  aria-invalid={!!message("color_hex")}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  ref={field.ref}
                />
              </div>
            )}
          />
          <FieldDescription>{t("colorHint")}</FieldDescription>
          <FieldError errors={message("color_hex")} />
        </Field>
      ) : null}

      {value ? (
        <Controller
          control={form.control}
          name="is_hidden"
          render={({ field }) => (
            <CheckRow label={t("is_hidden")} hint={t("hiddenHint")} checked={field.value} onChange={field.onChange} />
          )}
        />
      ) : null}

      {value && canDelete && inUse ? <p className="text-sm text-soft-foreground">{t("inUse")}</p> : null}

      {serverMessage ? (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm/6 text-destructive">
          {serverMessage}
        </p>
      ) : null}

      <DialogFooter className="gap-2 sm:justify-between">
        {value && canDelete && !inUse ? (
          <Button
            type="button"
            variant="outline"
            className="h-11 gap-1.5 rounded-lg px-3 border-danger-line text-destructive hover:bg-danger-soft hover:text-destructive"
            disabled={busy}
            onClick={() => {
              setServerMessage(undefined);
              setConfirming(true);
            }}
          >
            <Trash2 className="size-4" aria-hidden />
            {tDelete("button")}
          </Button>
        ) : (
          <span className="hidden sm:block" />
        )}
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button type="button" variant="outline" className="h-11 rounded-lg px-4" disabled={busy} onClick={onDone}>
            {t("cancel")}
          </Button>
          <Button type="submit" disabled={busy} className="h-11 rounded-lg px-5">
            {busy ? <LoaderCircle className="size-4.5 animate-spin" aria-hidden /> : null}
            {busy ? t("saving") : value ? t("save") : t("create")}
          </Button>
        </div>
      </DialogFooter>
    </form>
  );
}
