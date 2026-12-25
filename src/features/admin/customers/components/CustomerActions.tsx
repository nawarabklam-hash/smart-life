"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { Ban, CircleCheck, Mail, ShieldCheck, Store } from "lucide-react";
import { ActionDialog, ReasonDialog, type ActionDialogState, type SetFieldError } from "@/components/admin/ActionDialog";
import { formInputClass } from "@/components/admin/FormParts";
import { Button } from "@/components/admin/ui/button";
import { Dialog } from "@/components/admin/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/admin/ui/field";
import { Input } from "@/components/admin/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/admin/ui/native-select";
import { isApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import { useChangeEmail, useConvertToTrader, useDistricts, useSetBlocked } from "../hooks";
import {
  OTHER_DISTRICT,
  emailSchema,
  emptyShopForm,
  shopSchema,
  shopToInput,
  type AdminCustomerDetail,
  type AdminGovernorate,
  type EmailInput,
  type ShopForm,
} from "../schemas";

type GovernorateOption = Pick<AdminGovernorate, "id" | "name_ar">;
type DialogName = "block" | "unblock" | "email" | "convert";
type Done = "blocked" | "unblocked" | "email" | "converted";

const actionButton = "h-10 gap-1.5 rounded-lg px-3";

/**
 * The owner's actions on a customer page (SRS §6.7): block or unblock (§4.4), fix the email, and
 * convert to a trader (§4.3). Only the buttons the admin's abilities allow are shown; the server
 * refuses the rest anyway. After a success the page reloads its data from the server.
 */
export function CustomerActions({
  customer,
  canBlock,
  canConvert,
  governorates,
}: {
  customer: Pick<AdminCustomerDetail, "id" | "name" | "email" | "status" | "type">;
  canBlock: boolean;
  canConvert: boolean;
  governorates: GovernorateOption[];
}) {
  const t = useTranslations("Customers");
  const router = useRouter();
  const [open, setOpen] = useState<DialogName | null>(null);
  // Bumped on every open: the dialogs remount, so they never keep a value or an error from before.
  const [openCount, setOpenCount] = useState(0);
  const [done, setDone] = useState<Done | null>(null);
  const [error, setError] = useState<string>();
  const [refreshing, startRefresh] = useTransition();

  const block = useSetBlocked(customer.id);
  const email = useChangeEmail(customer.id);
  const convert = useConvertToTrader(customer.id);
  const busy = block.isPending || email.isPending || convert.isPending || refreshing;

  const blocked = customer.status === "blocked";
  const showConvert = canConvert && customer.type === "customer" && !blocked;
  if (!canBlock && !showConvert) return null;

  function openDialog(name: DialogName) {
    setError(undefined);
    setDone(null);
    setOpenCount((count) => count + 1);
    setOpen(name);
  }

  /** Runs a write; a 422 goes under its field, anything else above the buttons. */
  function run(task: () => Promise<unknown>, success: Done, setFieldError?: SetFieldError) {
    setError(undefined);
    task().then(
      () => {
        setOpen(null);
        setDone(success);
        startRefresh(() => router.refresh());
      },
      (cause: unknown) => {
        if (isApiError(cause)) {
          const fields = cause.fieldErrors ?? {};
          const handled = setFieldError ? Object.entries(fields).filter(([field, messages]) => setFieldError(field, messages[0] ?? "")) : [];
          if (handled.length > 0 && handled.length === Object.keys(fields).length) return;
          setError(cause.message || t("actions.error"));
          // A stale page (blocked meanwhile, already a trader): fresh data shows the real state.
          if (cause.status === 409) startRefresh(() => router.refresh());
          return;
        }
        setError(t("actions.error"));
      },
    );
  }

  const dialogState = { busy, error };

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap gap-2">
        {canBlock ? (
          blocked ? (
            <Button type="button" variant="outline" className={actionButton} onClick={() => openDialog("unblock")}>
              <ShieldCheck className="size-4" aria-hidden />
              {t("actions.unblock")}
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              className={cn(actionButton, "border-danger-line text-destructive hover:bg-danger-soft hover:text-destructive")}
              onClick={() => openDialog("block")}
            >
              <Ban className="size-4" aria-hidden />
              {t("actions.block")}
            </Button>
          )
        ) : null}
        {canBlock ? (
          <Button type="button" variant="outline" className={actionButton} onClick={() => openDialog("email")}>
            <Mail className="size-4" aria-hidden />
            {t("actions.email")}
          </Button>
        ) : null}
        {showConvert ? (
          <Button type="button" variant="outline" className={actionButton} onClick={() => openDialog("convert")}>
            <Store className="size-4" aria-hidden />
            {t("actions.convert")}
          </Button>
        ) : null}
      </div>

      {done ? (
        <p role="status" className="flex items-center gap-1.5 text-sm font-medium text-success">
          <CircleCheck className="size-4" aria-hidden />
          {t(`done.${done}`)}
        </p>
      ) : null}

      <Dialog
        open={open !== null}
        onOpenChange={(next) => {
          if (!next && !busy) setOpen(null);
        }}
      >
        {open === "block" ? (
          <ReasonDialog
            key={openCount}
            title={t("block.title", { name: customer.name })}
            description={t("block.text")}
            label={t("block.reason")}
            submitLabel={t("block.confirm")}
            destructive
            {...dialogState}
            onSubmit={(reason, setFieldError) => run(() => block.mutateAsync({ blocked: true, reason }), "blocked", setFieldError)}
          />
        ) : null}
        {open === "unblock" ? (
          <ActionDialog
            key={openCount}
            title={t("unblock.title", { name: customer.name })}
            description={t("unblock.text")}
            submitLabel={t("unblock.confirm")}
            {...dialogState}
            onSubmit={() => run(() => block.mutateAsync({ blocked: false }), "unblocked")}
          />
        ) : null}
        {open === "email" ? (
          <EmailDialog
            key={openCount}
            current={customer.email}
            {...dialogState}
            onSubmit={(value, setFieldError) => run(() => email.mutateAsync(value), "email", setFieldError)}
          />
        ) : null}
        {open === "convert" ? (
          <ConvertDialog
            key={openCount}
            name={customer.name}
            governorates={governorates}
            {...dialogState}
            onSubmit={(form, setFieldError) => run(() => convert.mutateAsync(shopToInput(form)), "converted", setFieldError)}
          />
        ) : null}
      </Dialog>
    </div>
  );
}

/** zod messages are keys under Customers.form; server messages are already translated. */
function useFieldMessage() {
  const t = useTranslations("Customers.form");
  return (error: { type?: string; message?: string } | undefined) => {
    if (!error?.message) return undefined;
    return [{ message: error.type === "server" ? error.message : t(error.message as Parameters<typeof t>[0]) }];
  };
}

function EmailDialog({
  current,
  onSubmit,
  ...state
}: ActionDialogState & { current: string; onSubmit: (email: string, setFieldError: SetFieldError) => void }) {
  const t = useTranslations("Customers.email");
  const fieldMessage = useFieldMessage();
  const id = useId();
  const form = useForm<EmailInput>({ resolver: zodResolver(emailSchema), defaultValues: { email: current } });
  const error = fieldMessage(form.formState.errors.email);

  const submit = form.handleSubmit(({ email }) =>
    onSubmit(email, (field, message) => {
      if (field !== "email") return false;
      form.setError("email", { type: "server", message });
      return true;
    }),
  );

  return (
    <ActionDialog title={t("title")} description={t("text")} submitLabel={t("confirm")} onSubmit={submit} {...state}>
      <Field data-invalid={!!error}>
        <FieldLabel htmlFor={id}>{t("label")}</FieldLabel>
        <Input
          placeholder={t("placeholder")}
          id={id}
          type="email"
          dir="ltr"
          autoComplete="off"
          autoFocus
          maxLength={190}
          className={formInputClass}
          aria-invalid={!!error}
          {...form.register("email")}
        />
        <FieldError errors={error} />
      </Field>
    </ActionDialog>
  );
}

function ConvertDialog({
  name,
  governorates,
  onSubmit,
  ...state
}: ActionDialogState & {
  name: string;
  governorates: GovernorateOption[];
  onSubmit: (form: ShopForm, setFieldError: SetFieldError) => void;
}) {
  const t = useTranslations("Customers.convert");
  const fieldMessage = useFieldMessage();
  const ids = useId();
  const id = (field: string) => `${ids}-${field}`;
  const form = useForm<ShopForm>({ resolver: zodResolver(shopSchema), defaultValues: emptyShopForm });
  const governorateId = useWatch({ control: form.control, name: "governorate_id" });
  const district = useWatch({ control: form.control, name: "district" });
  const districts = useDistricts(governorateId ? Number(governorateId) : undefined);

  const submit = form.handleSubmit((values) =>
    onSubmit(values, (field, message) => {
      const target = field === "district_id" ? "district" : field;
      if (!["shop_name", "governorate_id", "district", "district_other", "address"].includes(target)) return false;
      form.setError(target as keyof ShopForm, { type: "server", message });
      return true;
    }),
  );

  const errors = form.formState.errors;
  const text = (field: "shop_name" | "district_other" | "address", maxLength: number) => {
    const error = fieldMessage(errors[field]);
    return (
      <Field data-invalid={!!error}>
        <FieldLabel htmlFor={id(field)}>{t(field)}</FieldLabel>
        <Input placeholder={t(`placeholder.${field}` as Parameters<typeof t>[0])} id={id(field)} maxLength={maxLength} className={formInputClass} aria-invalid={!!error} {...form.register(field)} />
        <FieldError errors={error} />
      </Field>
    );
  };

  if (governorates.length === 0) {
    return (
      <ActionDialog title={t("title", { name })} description={t("noGovernorates")} submitLabel={t("confirm")} canSubmit={false} onSubmit={() => undefined} {...state} />
    );
  }

  const governorateError = fieldMessage(errors.governorate_id);
  const districtError = fieldMessage(errors.district);

  return (
    <ActionDialog title={t("title", { name })} description={t("text")} submitLabel={t("confirm")} onSubmit={submit} {...state}>
      {text("shop_name", 150)}
      <Field data-invalid={!!governorateError}>
        <FieldLabel htmlFor={id("governorate_id")}>{t("governorate")}</FieldLabel>
        <NativeSelect
          id={id("governorate_id")}
          className="w-full [&_select]:h-11 [&_select]:rounded-lg"
          aria-invalid={!!governorateError}
          {...form.register("governorate_id", {
            onChange: () => {
              form.setValue("district", "");
              form.setValue("district_other", "");
            },
          })}
        >
          <NativeSelectOption value="">{t("governoratePick")}</NativeSelectOption>
          {governorates.map((governorate) => (
            <NativeSelectOption key={governorate.id} value={String(governorate.id)}>
              {governorate.name_ar}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <FieldError errors={governorateError} />
      </Field>
      {governorateId ? (
        <Field data-invalid={!!districtError}>
          <FieldLabel htmlFor={id("district")}>{t("district")}</FieldLabel>
          <NativeSelect
            id={id("district")}
            className="w-full [&_select]:h-11 [&_select]:rounded-lg"
            aria-invalid={!!districtError}
            disabled={districts.isPending}
            {...form.register("district")}
          >
            <NativeSelectOption value="">{districts.isPending ? t("districtsLoading") : t("districtPick")}</NativeSelectOption>
            {(districts.data ?? []).map((item) => (
              <NativeSelectOption key={item.id} value={String(item.id)}>
                {item.name_ar}
              </NativeSelectOption>
            ))}
            <NativeSelectOption value={OTHER_DISTRICT}>{t("districtOther")}</NativeSelectOption>
          </NativeSelect>
          {districts.isError ? (
            <p role="alert" className="text-sm text-destructive">
              {t("districtsError")}{" "}
              <button type="button" className="font-medium underline underline-offset-4" onClick={() => void districts.refetch()}>
                {t("districtsRetry")}
              </button>
            </p>
          ) : null}
          <FieldError errors={districtError} />
        </Field>
      ) : null}
      {district === OTHER_DISTRICT ? text("district_other", 120) : null}
      {text("address", 255)}
    </ActionDialog>
  );
}
