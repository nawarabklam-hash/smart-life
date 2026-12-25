"use client";

import { useLayoutEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { CircleCheck, LoaderCircle } from "lucide-react";
import { Button } from "@/components/admin/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/admin/ui/field";
import { Input } from "@/components/admin/ui/input";
import { adminForgotPassword } from "../actions";
import { forgotSchema, type ForgotInput } from "../schemas";

/** Asks for a reset link by email. The answer is the same for any email (no account is revealed). */
export function ForgotPasswordForm() {
  const t = useTranslations("Password");
  const [sent, setSent] = useState(false);
  const [serverMessage, setServerMessage] = useState<string | undefined>();
  const [pending, startTransition] = useTransition();
  const form = useForm<ForgotInput>({ resolver: zodResolver(forgotSchema), defaultValues: { email: "" } });
  const error = form.formState.errors.email;

  // Next keeps a page you left alive, hidden: the form starts again on the next visit.
  const { reset } = form;
  useLayoutEffect(
    () => () => {
      reset();
      setSent(false);
      setServerMessage(undefined);
    },
    [reset],
  );

  const onSubmit = form.handleSubmit((values) => {
    setServerMessage(undefined);
    startTransition(async () => {
      const result = await adminForgotPassword(values);
      if (result.ok) {
        setSent(true);
        return;
      }
      const emailMessage = result.fieldErrors?.email?.[0];
      if (emailMessage) form.setError("email", { type: "server", message: emailMessage });
      else setServerMessage(result.message);
    });
  });

  const back = (
    <Link href="/admin/login" className="text-sm font-medium text-primary hover:underline">
      {t("backToLogin")}
    </Link>
  );

  if (sent) {
    return (
      <div className="grid gap-6">
        <p role="status" className="flex items-start gap-2 rounded-lg bg-success-soft px-4 py-3 text-sm/6 font-medium text-success">
          <CircleCheck className="mt-0.5 size-4.5 shrink-0" aria-hidden />
          {t("sent")}
        </p>
        {back}
      </div>
    );
  }

  return (
    <form method="post" onSubmit={onSubmit} noValidate>
      <FieldGroup className="gap-6">
        {serverMessage ? (
          <div role="alert" className="rounded-lg bg-destructive/10 px-4 py-3 text-sm/6 text-destructive">
            {serverMessage}
          </div>
        ) : null}
        <Field data-invalid={!!error}>
          <FieldLabel htmlFor="email">{t("email")}</FieldLabel>
          <Input
            placeholder={t("emailPlaceholder")}
            id="email"
            type="email"
            dir="ltr"
            inputMode="email"
            autoComplete="username"
            autoFocus
            className="h-11 px-3 text-base md:text-base"
            aria-invalid={!!error}
            {...form.register("email")}
          />
          <FieldError
            errors={
              error?.message
                ? [{ message: error.type === "server" ? error.message : t(`error.${error.message}` as Parameters<typeof t>[0]) }]
                : undefined
            }
          />
        </Field>
        <Button type="submit" size="lg" disabled={pending} className="h-11 w-full text-base">
          {pending ? <LoaderCircle className="size-5 animate-spin" aria-hidden /> : null}
          {pending ? t("sending") : t("send")}
        </Button>
        {back}
      </FieldGroup>
    </form>
  );
}
