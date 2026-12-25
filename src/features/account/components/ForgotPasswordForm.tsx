"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useLayoutEffect, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { buttonStyles } from "@/components/ui/button-styles";
import { FormAlert, TextField } from "@/components/ui/Field";
import { forgotPassword } from "../actions";
import { forgotSchema, type ForgotInput } from "../schemas";
import { useFieldError } from "./use-field-error";

/** Ask for a reset link. The answer is the same whether the email has an account or not (privacy). */
export function ForgotPasswordForm() {
  const t = useTranslations("Auth");
  const locale = useLocale();
  const fieldError = useFieldError();
  const [state, setState] = useState<{ sent: boolean; message?: string }>({
    sent: false,
  });
  const [pending, startTransition] = useTransition();
  // Next keeps the page alive after leaving it: coming back shows the form again (a mistyped email).
  useLayoutEffect(() => () => setState({ sent: false }), []);

  const form = useForm<ForgotInput>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: "" },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((values) => {
    setState({ sent: false });
    startTransition(async () => {
      const result = await forgotPassword(values, locale);
      setState(
        result.ok
          ? { sent: true }
          : {
              sent: false,
              message: result.fieldErrors?.email?.[0] ?? result.message,
            },
      );
    });
  });

  if (state.sent) return <FormAlert tone="success">{t("forgot.sent")}</FormAlert>;

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      {state.message ? <FormAlert>{state.message}</FormAlert> : null}
      <TextField
        label={t("fields.email")}
        type="email"
        dir="ltr"
        inputMode="email"
        autoComplete="email"
        autoFocus
        error={fieldError(errors.email)}
        {...form.register("email")}
      />
      <button type="submit" disabled={pending} className={buttonStyles({ className: "w-full text-base" })}>
        {pending ? <LoaderCircle className="size-5 animate-spin motion-reduce:animate-none" aria-hidden /> : null}
        {pending ? t("forgot.submitting") : t("forgot.submit")}
      </button>
    </form>
  );
}
