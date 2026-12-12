"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { CircleCheck, LoaderCircle } from "lucide-react";
import { FormGroup, formInputClass } from "@/components/admin/FormParts";
import { Button } from "@/components/admin/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/admin/ui/field";
import { Input } from "@/components/admin/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/admin/ui/radio-group";
import { ApiError } from "@/lib/api/errors";
import { useSaveOptionType } from "../hooks";
import {
  emptyTypeForm,
  isTypeFormField,
  optionDisplays,
  typeFormSchema,
  typeFormToInput,
  typeToForm,
  type AdminOptionType,
  type TypeForm as FormValues,
  type TypeFormField,
} from "../schemas";

/**
 * Create or edit an option type (SRS §6.6): names and how its values show in the store.
 * New: POST, then the type's page (to add its values). Edit: PATCH with only the fields that changed.
 * Switching to colours while a value has no colour is refused by the server (422 under display).
 */
export function OptionTypeForm({ type }: { type?: AdminOptionType }) {
  const t = useTranslations("OptionTypes.form");
  const tDisplay = useTranslations("OptionTypes.display");
  const router = useRouter();
  const save = useSaveOptionType(type?.id);
  const ids = useId();
  const [serverMessage, setServerMessage] = useState<string | undefined>();
  const [saved, setSaved] = useState(false);
  const [refreshing, startRefresh] = useTransition();

  const initial = type ? typeToForm(type) : emptyTypeForm;
  const form = useForm<FormValues>({ resolver: zodResolver(typeFormSchema), defaultValues: initial });
  const busy = save.isPending || refreshing;

  const message = (field: TypeFormField) => {
    const error = form.formState.errors[field];
    if (!error?.message) return undefined;
    return [{ message: error.type === "server" ? error.message : t(`error.${error.message}` as Parameters<typeof t>[0]) }];
  };
  const id = (field: TypeFormField) => `${ids}-${field}`;

  const submit = form.handleSubmit((values) => {
    setServerMessage(undefined);
    setSaved(false);
    const fields = (Object.keys(values) as TypeFormField[]).filter((key) => !type || values[key] !== initial[key]);
    if (type && fields.length === 0) {
      setSaved(true);
      return;
    }

    save.mutate(typeFormToInput(values, fields), {
      onSuccess: (result) =>
        startRefresh(() => {
          if (!type) {
            router.push(`/admin/option-types/${result.id}`);
            return;
          }
          form.reset(typeToForm(result));
          setSaved(true);
          router.refresh();
        }),
      onError: (failure) => {
        const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
        let placed = false;
        for (const [field, messages] of Object.entries(apiError.fieldErrors)) {
          if (isTypeFormField(field) && messages[0]) {
            form.setError(field, { type: "server", message: messages[0] }, { shouldFocus: !placed });
            placed = true;
          }
        }
        if (placed) return;
        setServerMessage(apiError.message || t("error.generic"));
        if (apiError.status === 401 || apiError.status === 404) startRefresh(() => router.refresh());
      },
    });
  });

  const text = (field: "name_ar" | "name_en", ltr = false) => (
    <Field data-invalid={!!message(field)}>
      <FieldLabel htmlFor={id(field)}>{t(field)}</FieldLabel>
      <Input
        placeholder={t(`placeholder.${field}` as Parameters<typeof t>[0])}
        id={id(field)}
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
    <form noValidate onSubmit={(event) => void submit(event)} className="grid gap-4">
      <FormGroup title={t("group")}>
        <div className="grid gap-4 sm:grid-cols-2">
          {text("name_ar")}
          {text("name_en", true)}
        </div>
        <Field data-invalid={!!message("display")}>
          <FieldLabel id={id("display")}>{t("display")}</FieldLabel>
          <Controller
            control={form.control}
            name="display"
            render={({ field }) => (
              <RadioGroup
                value={field.value}
                onValueChange={(value) => {
                  if (value === "swatch" || value === "button") field.onChange(value);
                }}
                aria-labelledby={id("display")}
                className="grid gap-2 sm:grid-cols-2"
              >
                {optionDisplays.map((value) => (
                  <label
                    key={value}
                    className="flex cursor-pointer items-start gap-3 rounded-lg p-3 ring-1 ring-foreground/10 has-data-checked:bg-primary/5 has-data-checked:ring-primary"
                  >
                    <RadioGroupItem value={value} className="mt-1" />
                    <span className="grid gap-0.5">
                      <span className="text-[0.9375rem] font-medium">{tDisplay(value)}</span>
                      <span className="text-sm text-soft-foreground">{t(`displayHint.${value}`)}</span>
                    </span>
                  </label>
                ))}
              </RadioGroup>
            )}
          />
          <FieldError errors={message("display")} />
        </Field>
      </FormGroup>

      {serverMessage ? (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm/6 text-destructive">
          {serverMessage}
        </p>
      ) : null}
      {saved ? (
        <p role="status" className="flex items-center gap-2 rounded-lg bg-success-soft px-3 py-2.5 text-sm/6 font-medium text-success">
          <CircleCheck className="size-4.5 shrink-0" aria-hidden />
          {t("saved")}
        </p>
      ) : null}

      <div className="flex justify-end">
        <Button type="submit" disabled={busy} className="h-11 w-full rounded-lg px-5 text-[0.9375rem] sm:w-auto">
          {busy ? <LoaderCircle className="size-4.5 animate-spin" aria-hidden /> : null}
          {busy ? t("saving") : type ? t("save") : t("create")}
        </Button>
      </div>
    </form>
  );
}
