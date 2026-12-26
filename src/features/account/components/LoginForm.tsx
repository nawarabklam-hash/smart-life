"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { buttonStyles } from "@/components/ui/button-styles";
import { FormAlert, PasswordField, TextField } from "@/components/ui/Field";
import { Link } from "@/i18n/navigation";
import { links } from "@/lib/links";
import { openFresh } from "@/lib/open-fresh";
import { login } from "../actions";
import { loginSchema, type LoginInput } from "../schemas";
import { useFieldError } from "./use-field-error";

/** Store sign-in. On success a full load opens `next` (the page the customer came from). */
export function LoginForm({ next }: { next: string }) {
  const t = useTranslations("Auth");
  const locale = useLocale();
  const fieldError = useFieldError();
  const [message, setMessage] = useState<string | undefined>();
  const [pending, startTransition] = useTransition();

  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((values) => {
    setMessage(undefined);
    startTransition(async () => {
      const result = await login(values, locale, next);
      if (result.goTo) return openFresh(result.goTo);
      // A wrong email or password comes back as a message for the whole form.
      setMessage(result.fieldErrors?.email?.[0] ?? result.fieldErrors?.password?.[0] ?? result.message);
    });
  });

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      {message ? <FormAlert>{message}</FormAlert> : null}
      <TextField
        label={t("fields.email")}
        type="email"
        dir="ltr"
        inputMode="email"
        autoComplete="username"
        autoFocus
        error={fieldError(errors.email)}
        {...form.register("email")}
      />
      <div className="flex flex-col gap-2">
        <PasswordField
          label={t("fields.password")}
          autoComplete="current-password"
          showLabel={t("fields.showPassword")}
          hideLabel={t("fields.hidePassword")}
          error={fieldError(errors.password)}
          {...form.register("password")}
        />
        <Link href={links.forgotPassword(next)} className="self-start text-sm font-semibold text-primary hover:underline">
          {t("login.forgot")}
        </Link>
      </div>
      <button type="submit" disabled={pending} className={buttonStyles({ className: "w-full text-base" })}>
        {pending ? <LoaderCircle className="size-5 animate-spin motion-reduce:animate-none" aria-hidden /> : null}
        {pending ? t("login.submitting") : t("login.submit")}
      </button>
    </form>
  );
}
