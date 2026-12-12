"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { CircleCheck, LoaderCircle } from "lucide-react";
import { Button } from "@/components/admin/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/admin/ui/field";
import { adminChangePassword } from "../actions";
import { changePasswordSchema, type ChangePasswordInput } from "../schemas";
import { PasswordInput } from "./PasswordInput";

const empty: ChangePasswordInput = { current_password: "", password: "", confirm: "" };

/**
 * Change one's own password (owner or staff), with the current one. On success the form clears and
 * says that the account's other devices were signed out; this one stays signed in.
 */
export function ChangePasswordForm() {
  const t = useTranslations("Password");
  const [done, setDone] = useState(false);
  const [serverMessage, setServerMessage] = useState<string | undefined>();
  const [showPassword, setShowPassword] = useState(false);
  const [pending, startTransition] = useTransition();
  const form = useForm<ChangePasswordInput>({ resolver: zodResolver(changePasswordSchema), defaultValues: empty });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((values) => {
    setServerMessage(undefined);
    setDone(false);
    startTransition(async () => {
      const result = await adminChangePassword(values);
      if (result.ok) {
        form.reset(empty);
        setShowPassword(false);
        setDone(true);
        return;
      }
      let placed = false;
      for (const name of ["current_password", "password"] as const) {
        const message = result.fieldErrors?.[name]?.[0];
        if (message) {
          form.setError(name, { type: "server", message }, { shouldFocus: !placed });
          placed = true;
        }
      }
      if (!placed) setServerMessage(result.message);
    });
  });

  const fieldError = (name: keyof ChangePasswordInput) => {
    const error = errors[name];
    if (!error?.message) return undefined;
    return [{ message: error.type === "server" ? error.message : t(`error.${error.message}` as Parameters<typeof t>[0]) }];
  };

  const password = (name: keyof ChangePasswordInput, label: string, autoComplete: string, hint?: string, placeholder?: string) => (
    <Field data-invalid={!!errors[name]}>
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      <PasswordInput
        id={name}
        shown={showPassword}
        onToggle={() => setShowPassword((shown) => !shown)}
        showLabel={t("showPassword")}
        hideLabel={t("hidePassword")}
        autoComplete={autoComplete}
        placeholder={placeholder}
        aria-invalid={!!errors[name]}
        {...form.register(name, { onChange: () => setDone(false) })}
      />
      {hint ? <FieldDescription>{hint}</FieldDescription> : null}
      <FieldError errors={fieldError(name)} />
    </Field>
  );

  return (
    <form onSubmit={onSubmit} noValidate>
      <FieldGroup className="gap-6">
        {done ? (
          <p role="status" className="flex items-start gap-2 rounded-lg bg-success-soft px-4 py-3 text-sm/6 font-medium text-success">
            <CircleCheck className="mt-0.5 size-4.5 shrink-0" aria-hidden />
            {t("changed")}
          </p>
        ) : null}
        {serverMessage ? (
          <p role="alert" className="rounded-lg bg-destructive/10 px-4 py-3 text-sm/6 text-destructive">
            {serverMessage}
          </p>
        ) : null}
        {password("current_password", t("current"), "current-password", undefined, t("currentPlaceholder"))}
        {password("password", t("password"), "new-password", t("passwordHint"), t("newPlaceholder"))}
        {password("confirm", t("confirm"), "new-password", undefined, t("confirmPlaceholder"))}
        <Button type="submit" size="lg" disabled={pending} className="h-11 w-full text-base sm:w-auto sm:px-8">
          {pending ? <LoaderCircle className="size-5 animate-spin" aria-hidden /> : null}
          {pending ? t("saving") : t("change")}
        </Button>
      </FieldGroup>
    </form>
  );
}
