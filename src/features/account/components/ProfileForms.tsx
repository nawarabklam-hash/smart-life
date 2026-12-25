"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useLayoutEffect, useState, useTransition, type ReactNode } from "react";
import { useForm, type FieldValues, type Path, type UseFormReturn } from "react-hook-form";
import { buttonStyles } from "@/components/ui/button-styles";
import { FormAlert, PasswordField, SelectField, TextField } from "@/components/ui/Field";
import type { AuthState } from "../actions";
import { changeEmail, changePassword, updateProfile } from "../account-actions";
import { emailSchema, passwordSchema, profileSchema, type EmailInput, type PasswordInput, type ProfileInput } from "../schemas";
import { useFieldError } from "./use-field-error";

type Status = { ok: boolean; message?: string };

/**
 * Submit with a server action: the server's field messages under their fields, any other message
 * on top, and a success note. `fields` are the form's own names (others go on top).
 */
function useSave<T extends FieldValues>(form: UseFormReturn<T>, fields: readonly Path<T>[]) {
  const [status, setStatus] = useState<Status | null>(null);
  const [pending, startTransition] = useTransition();
  // Next keeps the page alive after leaving it: its message is not for the next visit.
  useLayoutEffect(() => () => setStatus(null), []);

  const save = (run: () => Promise<AuthState>, after?: () => void) => {
    setStatus(null);
    startTransition(async () => {
      const result = await run();
      if (!result) return;
      if (result.ok) {
        setStatus({ ok: true });
        after?.();
        return;
      }
      let shown = false;
      for (const [field, messages] of Object.entries(result.fieldErrors ?? {})) {
        if ((fields as readonly string[]).includes(field)) {
          form.setError(field as Path<T>, { type: "server", message: messages[0] }, { shouldFocus: !shown });
          shown = true;
        }
      }
      if (!shown) setStatus({ ok: false, message: result.message });
    });
  };
  return { status, pending, save };
}

function Submit({ pending, label, pendingLabel }: { pending: boolean; label: string; pendingLabel: string }) {
  return (
    <button type="submit" disabled={pending} className={buttonStyles({ className: "w-full sm:w-auto sm:self-start" })}>
      {pending ? <LoaderCircle className="size-5 animate-spin motion-reduce:animate-none" aria-hidden /> : null}
      {pending ? pendingLabel : label}
    </button>
  );
}

function StatusNote({ status, success }: { status: Status | null; success: ReactNode }) {
  if (!status) return null;
  if (status.ok) return <FormAlert tone="success">{success}</FormAlert>;
  return status.message ? <FormAlert>{status.message}</FormAlert> : null;
}

/** Name, phone and the language of emails (PATCH /me). The email has its own form. */
export function ProfileForm({ initial }: { initial: ProfileInput }) {
  const t = useTranslations("Account");
  const auth = useTranslations("Auth");
  const locale = useLocale();
  const fieldError = useFieldError();
  const form = useForm<ProfileInput>({ resolver: zodResolver(profileSchema), defaultValues: initial });
  const { errors } = form.formState;
  const { status, pending, save } = useSave(form, ["name", "phone", "locale"]);

  const onSubmit = form.handleSubmit((values) =>
    save(
      () => updateProfile(values, locale),
      () => form.reset(values),
    ),
  );

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <StatusNote status={status} success={t("saved")} />
      <TextField label={auth("fields.name")} autoComplete="name" error={fieldError(errors.name)} {...form.register("name")} />
      <TextField
        label={auth("fields.phone")}
        optionalLabel={auth("fields.optional")}
        type="tel"
        dir="ltr"
        inputMode="tel"
        autoComplete="tel"
        hint={auth("fields.phoneHint")}
        error={fieldError(errors.phone)}
        {...form.register("phone")}
      />
      <SelectField
        label={t("profile.emailLocale")}
        hint={t("profile.emailLocaleHint")}
        error={fieldError(errors.locale)}
        {...form.register("locale")}
      >
        <option value="ar">{t("profile.ar")}</option>
        <option value="en">{t("profile.en")}</option>
      </SelectField>
      <Submit pending={pending} label={t("profile.detailsSubmit")} pendingLabel={t("profile.saving")} />
    </form>
  );
}

/** A new email, confirmed with the current password (PUT /me/email). */
export function EmailForm({ current }: { current: string }) {
  const t = useTranslations("Account");
  const auth = useTranslations("Auth");
  const locale = useLocale();
  const fieldError = useFieldError();
  const form = useForm<EmailInput>({ resolver: zodResolver(emailSchema), defaultValues: { email: "", current_password: "" } });
  const { errors } = form.formState;
  const { status, pending, save } = useSave(form, ["email", "current_password"]);

  const onSubmit = form.handleSubmit((values) =>
    save(
      () => changeEmail(values, locale),
      () => form.reset(),
    ),
  );

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <StatusNote status={status} success={t("profile.emailSaved")} />
      <p className="text-sm text-fg-muted">
        {t("profile.currentEmail")}{" "}
        <bdi dir="ltr" className="font-semibold text-fg">
          {current}
        </bdi>
      </p>
      <TextField
        label={t("profile.newEmail")}
        type="email"
        dir="ltr"
        inputMode="email"
        autoComplete="email"
        error={fieldError(errors.email)}
        {...form.register("email")}
      />
      <PasswordField
        label={t("profile.currentPassword")}
        autoComplete="current-password"
        showLabel={auth("fields.showPassword")}
        hideLabel={auth("fields.hidePassword")}
        error={fieldError(errors.current_password)}
        {...form.register("current_password")}
      />
      <Submit pending={pending} label={t("profile.emailSubmit")} pendingLabel={t("profile.saving")} />
    </form>
  );
}

/** A new password with the current one (PUT /me/password). */
export function PasswordForm() {
  const t = useTranslations("Account");
  const auth = useTranslations("Auth");
  const locale = useLocale();
  const fieldError = useFieldError();
  const form = useForm<PasswordInput>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { current_password: "", password: "", confirm: "" },
  });
  const { errors } = form.formState;
  const { status, pending, save } = useSave(form, ["current_password", "password"]);

  const onSubmit = form.handleSubmit((values) =>
    save(
      () => changePassword(values, locale),
      () => form.reset(),
    ),
  );
  const toggle = { showLabel: auth("fields.showPassword"), hideLabel: auth("fields.hidePassword") };

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <StatusNote status={status} success={t("profile.passwordSaved")} />
      <PasswordField
        label={t("profile.currentPassword")}
        autoComplete="current-password"
        error={fieldError(errors.current_password)}
        {...toggle}
        {...form.register("current_password")}
      />
      <PasswordField
        label={t("profile.newPassword")}
        autoComplete="new-password"
        hint={auth("fields.passwordHint")}
        error={fieldError(errors.password)}
        {...toggle}
        {...form.register("password")}
      />
      <PasswordField
        label={auth("fields.confirm")}
        autoComplete="new-password"
        error={fieldError(errors.confirm)}
        {...toggle}
        {...form.register("confirm")}
      />
      <Submit pending={pending} label={t("profile.passwordSubmit")} pendingLabel={t("profile.saving")} />
    </form>
  );
}
