"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { LoaderCircle, Trash2 } from "lucide-react";
import { CheckRow, formInputClass } from "@/components/admin/FormParts";
import { Button } from "@/components/admin/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/admin/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/admin/ui/field";
import { Input } from "@/components/admin/ui/input";
import { ApiError } from "@/lib/api/errors";
import { useDeleteDistrict, useSaveDistrict } from "../hooks";
import { districtFormSchema, districtFormToInput, districtToForm, type AdminDistrict, type DistrictForm } from "../schemas";

/**
 * Add a district to a governorate, or edit one (SRS §6.10): names, and hidden from customers.
 * An existing district can be deleted; a used one is refused by the server (409 IN_USE) and its
 * message says to hide it instead.
 */
export function DistrictDialog({
  governorate,
  district,
  open,
  onOpenChange,
}: {
  governorate: { id: number; name_ar: string };
  district: AdminDistrict | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("Locations.district");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-5 overflow-y-auto sm:max-w-md" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle className="text-lg/7 font-semibold">
            {district ? t("editTitle", { name: district.name_ar ?? "" }) : t("newTitle", { governorate: governorate.name_ar })}
          </DialogTitle>
          <DialogDescription className="sr-only">{t("hiddenHint")}</DialogDescription>
        </DialogHeader>
        {open ? (
          <DistrictFormBody
            key={district?.id ?? "new"}
            governorateId={governorate.id}
            district={district}
            onDone={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function DistrictFormBody({
  governorateId,
  district,
  onDone,
}: {
  governorateId: number;
  district: AdminDistrict | undefined;
  onDone: () => void;
}) {
  const t = useTranslations("Locations.district");
  const router = useRouter();
  const ids = useId();
  const save = useSaveDistrict(district?.id);
  const remove = useDeleteDistrict(district?.id ?? 0);
  const [serverMessage, setServerMessage] = useState<string | undefined>();
  const [confirming, setConfirming] = useState(false);
  const [refreshing, startRefresh] = useTransition();
  const busy = save.isPending || remove.isPending || refreshing;
  const form = useForm<DistrictForm>({ resolver: zodResolver(districtFormSchema), defaultValues: districtToForm(district) });

  const message = (field: "name_ar" | "name_en") => {
    const error = form.formState.errors[field];
    if (!error?.message) return undefined;
    return [{ message: error.type === "server" ? error.message : t(`error.${error.message}` as Parameters<typeof t>[0]) }];
  };

  function done() {
    onDone();
    startRefresh(() => router.refresh());
  }

  const submit = form.handleSubmit((values) => {
    setServerMessage(undefined);
    const input = districtFormToInput(values);
    save.mutate(district ? input : { ...input, governorate_id: governorateId }, {
      onSuccess: done,
      onError: (failure) => {
        const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
        let placed = false;
        for (const field of ["name_ar", "name_en"] as const) {
          const messages = apiError.fieldErrors[field];
          if (messages?.[0]) {
            form.setError(field, { type: "server", message: messages[0] }, { shouldFocus: !placed });
            placed = true;
          }
        }
        if (!placed) setServerMessage(apiError.message || t("error.generic"));
      },
    });
  });

  function deleteDistrict() {
    setServerMessage(undefined);
    remove.mutate(undefined, {
      onSuccess: done,
      onError: (failure) => {
        const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
        setConfirming(false);
        setServerMessage(apiError.message || t("error.generic"));
      },
    });
  }

  if (confirming && district) {
    return (
      <div className="grid gap-5">
        <div className="grid gap-1.5">
          <p className="font-semibold">{t("deleteTitle", { name: district.name_ar ?? "" })}</p>
          <p className="text-sm/6 text-soft-foreground">{t("deleteText")}</p>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" className="h-11 rounded-lg px-4" disabled={busy} onClick={() => setConfirming(false)}>
            {t("cancel")}
          </Button>
          <Button
            type="button"
            variant="destructive"
            className="h-11 gap-1.5 rounded-lg bg-destructive px-4 text-primary-foreground hover:bg-destructive/90"
            disabled={busy}
            onClick={deleteDistrict}
          >
            {busy ? <LoaderCircle className="size-4.5 animate-spin" aria-hidden /> : null}
            {t("deleteConfirm")}
          </Button>
        </DialogFooter>
      </div>
    );
  }

  const text = (field: "name_ar" | "name_en", ltr = false) => (
    <Field data-invalid={!!message(field)}>
      <FieldLabel htmlFor={`${ids}-${field}`}>{t(field)}</FieldLabel>
      <Input
        placeholder={t(`placeholder.${field}` as Parameters<typeof t>[0])}
        id={`${ids}-${field}`}
        dir={ltr ? "ltr" : undefined}
        autoComplete="off"
        maxLength={120}
        className={formInputClass}
        aria-invalid={!!message(field)}
        {...form.register(field)}
      />
      <FieldError errors={message(field)} />
    </Field>
  );

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.stopPropagation();
        void submit(event);
      }}
      className="grid gap-4"
    >
      {text("name_ar")}
      {text("name_en", true)}
      <Controller
        control={form.control}
        name="is_hidden"
        render={({ field }) => <CheckRow label={t("is_hidden")} hint={t("hiddenHint")} checked={field.value} onChange={field.onChange} />}
      />
      {serverMessage ? (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm/6 text-destructive">
          {serverMessage}
        </p>
      ) : null}
      <DialogFooter className="gap-2 sm:justify-between">
        {district ? (
          <Button
            type="button"
            variant="outline"
            className="h-11 gap-1.5 rounded-lg px-3 border-danger-line text-destructive hover:bg-danger-soft hover:text-destructive"
            disabled={busy}
            onClick={() => {
              setServerMessage(undefined);
              setConfirming(true);
            }}
          >
            <Trash2 className="size-4" aria-hidden />
            {t("delete")}
          </Button>
        ) : (
          <span className="hidden sm:block" />
        )}
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button type="button" variant="outline" className="h-11 rounded-lg px-4" disabled={busy} onClick={onDone}>
            {t("cancel")}
          </Button>
          <Button type="submit" className="h-11 gap-1.5 rounded-lg px-5" disabled={busy}>
            {busy ? <LoaderCircle className="size-4.5 animate-spin" aria-hidden /> : null}
            {busy ? t("saving") : district ? t("save") : t("create")}
          </Button>
        </div>
      </DialogFooter>
    </form>
  );
}
