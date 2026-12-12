"use client";

import { useId, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { LoaderCircle, Plus } from "lucide-react";
import { formInputClass } from "@/components/admin/FormParts";
import { Button } from "@/components/admin/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/admin/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/admin/ui/field";
import { Input } from "@/components/admin/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/admin/ui/radio-group";
import { ApiError } from "@/lib/api/errors";
import { useQuickOptionType } from "../hooks";
import { quickTypeSchema, type QuickTypeForm } from "../schemas";
import type { AdminOptionType } from "../variants";

const displays = ["button", "swatch"] as const;

/**
 * "New option type" from the product's options (owner's request, not in the SRS; like the quick
 * brand): names and how it shows, through the normal POST /admin/option-types. The new type is added
 * to the product at once; its values are added with "new value" below it.
 */
export function QuickOptionTypeDialog({ onCreated }: { onCreated: (type: AdminOptionType) => void }) {
  const t = useTranslations("Products.quickType");
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button type="button" variant="outline" className="h-11 shrink-0 gap-1.5 rounded-lg px-3" onClick={() => setOpen(true)}>
        <Plus className="size-4" aria-hidden />
        {t("button")}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] gap-5 overflow-y-auto sm:max-w-md" showCloseButton={false}>
          <DialogHeader>
            <DialogTitle className="text-lg/7 font-semibold">{t("title")}</DialogTitle>
            <DialogDescription className="text-sm/6 text-soft-foreground">{t("text")}</DialogDescription>
          </DialogHeader>
          {open ? (
            <QuickTypeFormBody
              onCancel={() => setOpen(false)}
              onCreated={(type) => {
                onCreated(type);
                setOpen(false);
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

function QuickTypeFormBody({ onCancel, onCreated }: { onCancel: () => void; onCreated: (type: AdminOptionType) => void }) {
  const t = useTranslations("Products.quickType");
  const ids = useId();
  const save = useQuickOptionType();
  const [serverMessage, setServerMessage] = useState<string | undefined>();
  const form = useForm<QuickTypeForm>({
    resolver: zodResolver(quickTypeSchema),
    defaultValues: { name_ar: "", name_en: "", display: "button" },
  });

  const message = (field: keyof QuickTypeForm) => {
    const error = form.formState.errors[field];
    if (!error?.message) return undefined;
    return [{ message: error.type === "server" ? error.message : t(`error.${error.message}` as Parameters<typeof t>[0]) }];
  };

  const submit = form.handleSubmit((values) => {
    setServerMessage(undefined);
    save.mutate(
      { name_ar: values.name_ar.trim(), name_en: values.name_en.trim() || null, display: values.display },
      {
        onSuccess: onCreated,
        onError: (failure) => {
          const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
          let placed = false;
          for (const field of ["name_ar", "name_en", "display"] as const) {
            const messages = apiError.fieldErrors[field];
            if (messages?.[0]) {
              form.setError(field, { type: "server", message: messages[0] }, { shouldFocus: !placed });
              placed = true;
            }
          }
          if (!placed) setServerMessage(apiError.message || t("error.generic"));
        },
      },
    );
  });

  const text = (field: "name_ar" | "name_en", ltr = false) => (
    <Field data-invalid={!!message(field)}>
      <FieldLabel htmlFor={`${ids}-${field}`}>{t(field)}</FieldLabel>
      <Input
        placeholder={t(`placeholder.${field}` as Parameters<typeof t>[0])}
        id={`${ids}-${field}`}
        dir={ltr ? "ltr" : undefined}
        autoComplete="off"
        maxLength={60}
        className={formInputClass}
        aria-invalid={!!message(field)}
        {...form.register(field)}
      />
      <FieldError errors={message(field)} />
    </Field>
  );

  return (
    // Its own form element in a portal: React still bubbles the submit through the component tree,
    // so it is stopped here.
    <form
      noValidate
      onSubmit={(event) => {
        event.stopPropagation();
        void submit(event);
      }}
      className="grid gap-4"
    >
      {text("name_ar")}
      {text("name_en", true)}
      <Field data-invalid={!!message("display")}>
        <FieldLabel id={`${ids}-display`}>{t("display")}</FieldLabel>
        <Controller
          control={form.control}
          name="display"
          render={({ field }) => (
            <RadioGroup
              value={field.value}
              onValueChange={(value) => {
                if (value === "swatch" || value === "button") field.onChange(value);
              }}
              aria-labelledby={`${ids}-display`}
              className="grid gap-2"
            >
              {displays.map((value) => (
                <label
                  key={value}
                  className="flex cursor-pointer items-start gap-3 rounded-lg p-3 ring-1 ring-foreground/10 has-data-checked:bg-primary/5 has-data-checked:ring-primary"
                >
                  <RadioGroupItem value={value} className="mt-1" />
                  <span className="grid gap-0.5">
                    <span className="text-[0.9375rem] font-medium">{t(`displays.${value}`)}</span>
                    <span className="text-sm text-soft-foreground">{t(`displayHint.${value}`)}</span>
                  </span>
                </label>
              ))}
            </RadioGroup>
          )}
        />
        <FieldError errors={message("display")} />
      </Field>
      {serverMessage ? (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm/6 text-destructive">
          {serverMessage}
        </p>
      ) : null}
      <DialogFooter>
        <Button type="button" variant="outline" className="h-11 rounded-lg px-4" disabled={save.isPending} onClick={onCancel}>
          {t("cancel")}
        </Button>
        <Button type="submit" className="h-11 rounded-lg px-5" disabled={save.isPending}>
          {save.isPending ? <LoaderCircle className="size-4.5 animate-spin" aria-hidden /> : null}
          {save.isPending ? t("saving") : t("create")}
        </Button>
      </DialogFooter>
    </form>
  );
}
