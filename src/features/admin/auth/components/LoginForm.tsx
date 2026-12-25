"use client";

import { useLayoutEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { Button } from "@/components/admin/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/admin/ui/field";
import { Input } from "@/components/admin/ui/input";
import { openFresh } from "@/lib/open-fresh";
import { adminLogin } from "../actions";
import { loginSchema, type LoginInput } from "../schemas";

/** 44px tall fields (comfortable to tap) and 16px text (iOS does not zoom in on focus). */
const fieldClass = "h-11 px-3 text-base md:text-base";

export function LoginForm() {
  const t = useTranslations("Login");
  const [serverMessage, setServerMessage] = useState<string | undefined>();
  const [showPassword, setShowPassword] = useState(false);
  const [pending, startTransition] = useTransition();

  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });
  const { errors } = form.formState;

  // Next keeps a page you left alive, hidden: the typed password must not stay in it.
  const { resetField } = form;
  useLayoutEffect(
    () => () => {
      resetField("password");
      setServerMessage(undefined);
      setShowPassword(false);
    },
    [resetField],
  );

  const onSubmit = form.handleSubmit((values) => {
    setServerMessage(undefined);
    startTransition(async () => {
      const result = await adminLogin(values);
      // A full load: nothing of an account used before in this tab stays in memory.
      if (result.ok) return openFresh("/admin");
      const fieldErrors = Object.entries(result.fieldErrors ?? {});
      for (const [field, messages] of fieldErrors) {
        if (field === "email" || field === "password") {
          form.setError(field, { type: "server", message: messages[0] });
        }
      }
      if (fieldErrors.length === 0) setServerMessage(result.message);
    });
  });

  // Client messages are keys from schemas.ts; server messages are already translated.
  const fieldError = (name: keyof LoginInput) => {
    const error = errors[name];
    if (!error?.message) return undefined;
    const message = error.type === "server" ? error.message : t(error.message as Parameters<typeof t>[0]);
    return [{ message }];
  };

  return (
    <form method="post" onSubmit={onSubmit} noValidate>
      <FieldGroup className="gap-6">
        {serverMessage ? (
          <div role="alert" className="rounded-lg bg-destructive/10 px-4 py-3 text-sm/6 text-destructive">
            {serverMessage}
          </div>
        ) : null}

        <Field data-invalid={!!errors.email}>
          <FieldLabel htmlFor="email">{t("email")}</FieldLabel>
          <Input
            placeholder={t("emailPlaceholder")}
            id="email"
            type="email"
            dir="ltr"
            inputMode="email"
            autoComplete="username"
            autoFocus
            className={fieldClass}
            aria-invalid={!!errors.email}
            {...form.register("email")}
          />
          <FieldError errors={fieldError("email")} />
        </Field>

        <Field data-invalid={!!errors.password}>
          <FieldLabel htmlFor="password">{t("password")}</FieldLabel>
          {/* The password is typed left to right, so the wrapper is LTR and the toggle sits at its end. */}
          <div className="relative" dir="ltr">
            <Input
              placeholder={t("passwordPlaceholder")}
              id="password"
              type={showPassword ? "text" : "password"}
              dir="ltr"
              autoComplete="current-password"
              className={`${fieldClass} pe-11`}
              aria-invalid={!!errors.password}
              {...form.register("password")}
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
          <FieldError errors={fieldError("password")} />
          <Link href="/admin/forgot-password" className="self-start text-sm font-medium text-primary hover:underline">
            {t("forgot")}
          </Link>
        </Field>

        <Button type="submit" size="lg" disabled={pending} className="h-11 w-full text-base">
          {pending ? <LoaderCircle className="size-5 animate-spin" aria-hidden /> : null}
          {pending ? t("submitting") : t("submit")}
        </Button>
      </FieldGroup>
    </form>
  );
}
