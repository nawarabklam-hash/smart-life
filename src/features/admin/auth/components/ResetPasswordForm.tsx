"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { CircleCheck, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { Button, buttonVariants } from "@/components/admin/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/admin/ui/field";
import { Input } from "@/components/admin/ui/input";
import { cn } from "@/lib/utils";
import { adminResetPassword } from "../actions";
import { resetSchema, type ResetInput } from "../schemas";

const fieldClass = "h-11 px-3 text-base md:text-base";

/**
 * Sets a password from the emailed link (a reset link or a staff invite): the token and email come
 * from the link. A link without them, or one the server refuses (expired, used), offers a new one.
 */
export function ResetPasswordForm({ token, email }: { token: string; email: string }) {
  const t = useTranslations("Password");
  const [done, setDone] = useState(false);
  const [serverMessage, setServerMessage] = useState<string | undefined>();
  const [showPassword, setShowPassword] = useState(false);
  const [pending, startTransition] = useTransition();
  const form = useForm<ResetInput>({ resolver: zodResolver(resetSchema), defaultValues: { password: "", confirm: "" } });
  const { errors } = form.formState;

  const newLink = (
    <Link href="/admin/forgot-password" className="text-sm font-medium text-primary hover:underline">
      {t("newLink")}
    </Link>
  );

  if (!token || !email) {
    return (
      <div className="grid gap-6">
        <p role="alert" className="rounded-lg bg-destructive/10 px-4 py-3 text-sm/6 text-destructive">
          {t("invalidLink")}
        </p>
        {newLink}
      </div>
    );
  }

  if (done) {
    return (
      <div className="grid gap-6">
        <p role="status" className="flex items-start gap-2 rounded-lg bg-success-soft px-4 py-3 text-sm/6 font-medium text-success">
          <CircleCheck className="mt-0.5 size-4.5 shrink-0" aria-hidden />
          {t("done")}
        </p>
        <Link href="/admin/login" className={cn(buttonVariants({ size: "lg" }), "h-11 w-full text-base")}>
          {t("toLogin")}
        </Link>
      </div>
    );
  }

  const onSubmit = form.handleSubmit((values) => {
    setServerMessage(undefined);
    startTransition(async () => {
      const result = await adminResetPassword({ token, email, password: values.password });
      if (result.ok) {
        setDone(true);
        return;
      }
      const passwordMessage = result.fieldErrors?.password?.[0];
      if (passwordMessage) form.setError("password", { type: "server", message: passwordMessage });
      // A bad or expired token comes back on `email` or `token`: shown above the form, with a new link.
      else setServerMessage(result.fieldErrors?.email?.[0] ?? result.fieldErrors?.token?.[0] ?? result.message);
    });
  });

  const fieldError = (name: keyof ResetInput) => {
    const error = errors[name];
    if (!error?.message) return undefined;
    return [{ message: error.type === "server" ? error.message : t(`error.${error.message}` as Parameters<typeof t>[0]) }];
  };

  const password = (name: keyof ResetInput, autoFocus: boolean) => (
    <Field data-invalid={!!errors[name]}>
      <FieldLabel htmlFor={name}>{t(name)}</FieldLabel>
      {/* Passwords are typed left to right, so the wrapper is LTR and the toggle sits at its end. */}
      <div className="relative" dir="ltr">
        <Input
          id={name}
          type={showPassword ? "text" : "password"}
          dir="ltr"
          autoComplete="new-password"
          autoFocus={autoFocus}
          className={`${fieldClass} pe-11`}
          aria-invalid={!!errors[name]}
          {...form.register(name)}
        />
        <button
          type="button"
          onClick={() => setShowPassword((shown) => !shown)}
          aria-label={showPassword ? t("hidePassword") : t("showPassword")}
          aria-pressed={showPassword}
          className="absolute inset-y-0 end-0 flex w-11 items-center justify-center rounded-e-lg text-muted-foreground transition-colors duration-300 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          {showPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
        </button>
      </div>
      <FieldError errors={fieldError(name)} />
    </Field>
  );

  return (
    <form onSubmit={onSubmit} noValidate>
      <FieldGroup className="gap-6">
        {serverMessage ? (
          <div role="alert" className="grid gap-2 rounded-lg bg-destructive/10 px-4 py-3 text-sm/6 text-destructive">
            <p>{serverMessage}</p>
            {newLink}
          </div>
        ) : null}
        <p className="text-sm text-soft-foreground">
          <bdi dir="ltr">{email}</bdi>
        </p>
        {password("password", true)}
        {password("confirm", false)}
        <Button type="submit" size="lg" disabled={pending} className="h-11 w-full text-base">
          {pending ? <LoaderCircle className="size-5 animate-spin" aria-hidden /> : null}
          {pending ? t("saving") : t("save")}
        </Button>
      </FieldGroup>
    </form>
  );
}
