"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { Wallet } from "lucide-react";
import { formInputClass } from "@/components/admin/FormParts";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/admin/ui/field";
import { Input } from "@/components/admin/ui/input";
import { Textarea } from "@/components/admin/ui/textarea";
import { ImageField } from "@/features/admin/uploads/components/ImageField";
import { useSaveShamcash } from "../hooks";
import { shamcashFormSchema, shamcashFormToInput, shamcashToForm, type ShamcashForm, type ShamcashSettings } from "../schemas";
import { SettingsCard, failureStatus, useFieldMessage, type SaveStatus } from "./SettingsCard";

const fields = ["account_number", "account_name", "qr_path", "instructions_ar", "instructions_en"] as const;

/**
 * Sham Cash (SRS §6.12): the account number and holder's name, its QR image, and the instructions
 * in each language, shown to a customer who pays with Sham Cash.
 */
export function ShamcashSettingsForm({ shamcash }: { shamcash: ShamcashSettings }) {
  const t = useTranslations("Settings");
  const router = useRouter();
  const ids = useId();
  const id = (field: string) => `${ids}-${field}`;
  const save = useSaveShamcash();
  const [status, setStatus] = useState<SaveStatus>();
  const [refreshing, startRefresh] = useTransition();
  const fieldMessage = useFieldMessage();
  const form = useForm<ShamcashForm>({ resolver: zodResolver(shamcashFormSchema), defaultValues: shamcashToForm(shamcash) });
  const errors = form.formState.errors;

  const submit = form.handleSubmit((values) => {
    setStatus(undefined);
    save.mutate(shamcashFormToInput(values), {
      onSuccess: (saved) => {
        form.reset(shamcashToForm(saved));
        setStatus({ kind: "saved" });
        startRefresh(() => router.refresh());
      },
      onError: (failure) =>
        setStatus(
          failureStatus(failure, t("common.error"), (field, message) => {
            const target = fields.find((name) => name === field);
            if (!target) return false;
            form.setError(target, { type: "server", message });
            return true;
          }),
        ),
    });
  });

  const text = (field: "account_number" | "account_name", maxLength: number, ltr = false) => {
    const error = fieldMessage(errors[field]);
    return (
      <Field data-invalid={!!error}>
        <FieldLabel htmlFor={id(field)}>{t(`shamcash.${field}`)}</FieldLabel>
        <Input
          placeholder={t(`shamcash.placeholder.${field}` as Parameters<typeof t>[0])}
          id={id(field)}
          dir={ltr ? "ltr" : undefined}
          autoComplete="off"
          maxLength={maxLength}
          className={formInputClass}
          aria-invalid={!!error}
          {...form.register(field)}
        />
        <FieldError errors={error} />
      </Field>
    );
  };

  const instructions = (field: "instructions_ar" | "instructions_en") => {
    const error = fieldMessage(errors[field]);
    return (
      <Field data-invalid={!!error}>
        <FieldLabel htmlFor={id(field)}>{t(`shamcash.${field}`)}</FieldLabel>
        <Textarea
          placeholder={t(`shamcash.placeholder.${field}` as Parameters<typeof t>[0])}
          id={id(field)}
          dir={field === "instructions_en" ? "ltr" : undefined}
          rows={4}
          maxLength={1000}
          className="min-h-28 text-base md:text-base"
          aria-invalid={!!error}
          {...form.register(field)}
        />
        <FieldDescription>{t("shamcash.instructionsHint")}</FieldDescription>
        <FieldError errors={error} />
      </Field>
    );
  };

  return (
    <SettingsCard
      id="shamcash"
      title={t("sections.shamcash")}
      hint={t("shamcash.hint")}
      icon={Wallet}
      busy={save.isPending || refreshing}
      status={status}
      onSubmit={() => void submit()}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {text("account_number", 64, true)}
        {text("account_name", 100)}
      </div>
      <Controller
        control={form.control}
        name="qr_path"
        render={({ field }) => (
          <ImageField
            purpose="shamcash_qr"
            label={t("shamcash.qr")}
            hint={t("shamcash.qrHint")}
            saved={shamcash.qr_path && shamcash.qr_url ? { path: shamcash.qr_path, url: shamcash.qr_url } : null}
            value={field.value}
            onChange={field.onChange}
            error={errors.qr_path?.message}
          />
        )}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        {instructions("instructions_ar")}
        {instructions("instructions_en")}
      </div>
    </SettingsCard>
  );
}
