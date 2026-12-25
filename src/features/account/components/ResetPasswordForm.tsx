"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { buttonStyles } from "@/components/ui/button-styles";
import { FormAlert, PasswordField } from "@/components/ui/Field";
import { Link } from "@/i18n/navigation";
import { links } from "@/lib/links";
import { resetPassword } from "../actions";
import { resetSchema, type ResetInput } from "../schemas";
import { useFieldError } from "./use-field-error";

/** A new password from the emailed link (token and email come from the link). Then the customer signs in. */
export function ResetPasswordForm({ token, email }: { token: string; email: string }) {
  const t = useTranslations("Auth");
  const locale = useLocale();
  const fieldError = useFieldError();
  const [state, setState] = useState<{ done: boolean; message?: string }>({
    done: false,
  });
  const [pending, startTransition] = useTransition();

  const form = useForm<ResetInput>({
    resolver: zodResolver(resetSchema),
    defaultValues: { password: "", confirm: "" },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((values) => {
    setState({ done: false });
    startTransition(async () => {
      const result = await resetPassword({ token, email, password: values.password }, locale);
      if (result.ok) return setState({ done: true });
      const passwordError = result.fieldErrors?.password?.[0];
      if (passwordError) form.setError("password", { type: "server", message: passwordError });
      // An expired or used link comes back on `token` or `email`: a message for the whole form.
      else
        setState({
          done: false,
          message: result.fieldErrors?.token?.[0] ?? result.fieldErrors?.email?.[0] ?? result.message,
        });
    });
  });

  if (state.done) {
    return (
      <div className="flex flex-col gap-5">
        <FormAlert tone="success">{t("reset.done")}</FormAlert>
        <Link href={links.login()} className={buttonStyles({ className: "w-full text-base" })}>
          {t("reset.login")}
        </Link>
      </div>
    );
  }

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      {state.message ? (
        <FormAlert>
          {state.message}{" "}
          <Link href={links.forgotPassword()} className="font-semibold underline">
            {t("reset.requestNew")}
          </Link>
        </FormAlert>
      ) : null}
      <p className="text-sm text-fg-muted">
        <bdi dir="ltr">{email}</bdi>
      </p>
      <PasswordField
        label={t("fields.newPassword")}
        autoComplete="new-password"
        autoFocus
        hint={t("fields.passwordHint")}
        showLabel={t("fields.showPassword")}
        hideLabel={t("fields.hidePassword")}
        error={fieldError(errors.password)}
        {...form.register("password")}
      />
      <PasswordField
        label={t("fields.confirm")}
        autoComplete="new-password"
        showLabel={t("fields.showPassword")}
        hideLabel={t("fields.hidePassword")}
        error={fieldError(errors.confirm)}
        {...form.register("confirm")}
      />
      <button type="submit" disabled={pending} className={buttonStyles({ className: "w-full text-base" })}>
        {pending ? <LoaderCircle className="size-5 animate-spin motion-reduce:animate-none" aria-hidden /> : null}
        {pending ? t("reset.submitting") : t("reset.submit")}
      </button>
    </form>
  );
}
