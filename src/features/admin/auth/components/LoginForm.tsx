"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { Button } from "@/components/admin/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/admin/ui/field";
import { Input } from "@/components/admin/ui/input";
import { adminLogin } from "../actions";
import { loginSchema, type LoginInput } from "../schemas";

export function LoginForm() {
  const t = useTranslations("Login");
  const [serverMessage, setServerMessage] = useState<string | undefined>();
  const [pending, startTransition] = useTransition();

  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });
  const { errors } = form.formState;

  // Client messages are keys from schemas.ts; server messages are already translated.
  const clientMessage = (key: string | undefined) =>
    key ? [{ message: t(key as Parameters<typeof t>[0]) }] : undefined;

  const onSubmit = form.handleSubmit((values) => {
    setServerMessage(undefined);
    startTransition(async () => {
      const result = await adminLogin(values);
      // On success the action redirects, so we only get here on failure.
      for (const [field, messages] of Object.entries(result.fieldErrors ?? {})) {
        if (field === "email" || field === "password") {
          form.setError(field, { type: "server", message: messages[0] });
        }
      }
      if (!result.fieldErrors || Object.keys(result.fieldErrors).length === 0) {
        setServerMessage(result.message);
      }
    });
  });

  const fieldError = (name: keyof LoginInput) => {
    const error = errors[name];
    if (!error?.message) return undefined;
    return error.type === "server" ? [{ message: error.message }] : clientMessage(error.message);
  };

  return (
    <form onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <Field data-invalid={!!errors.email}>
          <FieldLabel htmlFor="email">{t("email")}</FieldLabel>
          <Input
            id="email"
            type="email"
            dir="ltr"
            autoComplete="username"
            aria-invalid={!!errors.email}
            {...form.register("email")}
          />
          <FieldError errors={fieldError("email")} />
        </Field>

        <Field data-invalid={!!errors.password}>
          <FieldLabel htmlFor="password">{t("password")}</FieldLabel>
          <Input
            id="password"
            type="password"
            dir="ltr"
            autoComplete="current-password"
            aria-invalid={!!errors.password}
            {...form.register("password")}
          />
          <FieldError errors={fieldError("password")} />
        </Field>

        {serverMessage ? <FieldError>{serverMessage}</FieldError> : null}

        <Button type="submit" size="lg" disabled={pending}>
          {pending ? t("submitting") : t("submit")}
        </Button>
      </FieldGroup>
    </form>
  );
}
