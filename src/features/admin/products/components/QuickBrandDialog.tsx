"use client";

import { useId, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { LoaderCircle, Plus } from "lucide-react";
import { formInputClass } from "@/components/admin/FormParts";
import { Button } from "@/components/admin/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/admin/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/admin/ui/field";
import { Input } from "@/components/admin/ui/input";
import { ApiError } from "@/lib/api/errors";
import { useQuickBrand } from "../hooks";
import { quickBrandSchema, type AdminBrand, type QuickBrandForm } from "../schemas";

/**
 * "New brand" from the product form (owner's decision, not in the SRS): names only, through the
 * normal POST /admin/brands. The new brand is chosen in the form at once; its logo is added later on
 * the brand's page.
 */
export function QuickBrandDialog({ onCreated }: { onCreated: (brand: AdminBrand) => void }) {
  const t = useTranslations("Products.quickBrand");
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button type="button" variant="outline" className="h-11 shrink-0 gap-1.5 rounded-lg px-3" onClick={() => setOpen(true)}>
        <Plus className="size-4" aria-hidden />
        {t("title")}
      </Button>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
        }}
      >
        <DialogContent className="gap-5 sm:max-w-md" showCloseButton={false}>
          <DialogHeader>
            <DialogTitle className="text-lg/7 font-semibold">{t("title")}</DialogTitle>
            <DialogDescription className="text-sm/6 text-soft-foreground">{t("text")}</DialogDescription>
          </DialogHeader>
          {open ? (
            <QuickBrandForm
              onCancel={() => setOpen(false)}
              onCreated={(brand) => {
                onCreated(brand);
                setOpen(false);
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

function QuickBrandForm({ onCancel, onCreated }: { onCancel: () => void; onCreated: (brand: AdminBrand) => void }) {
  const t = useTranslations("Products.quickBrand");
  const ids = useId();
  const save = useQuickBrand();
  const [serverMessage, setServerMessage] = useState<string | undefined>();
  const form = useForm<QuickBrandForm>({ resolver: zodResolver(quickBrandSchema), defaultValues: { name_ar: "", name_en: "" } });

  const message = (field: keyof QuickBrandForm) => {
    const error = form.formState.errors[field];
    if (!error?.message) return undefined;
    return [{ message: error.type === "server" ? error.message : t(`error.${error.message}` as Parameters<typeof t>[0]) }];
  };

  const submit = form.handleSubmit((values) => {
    setServerMessage(undefined);
    save.mutate(
      { name_ar: values.name_ar.trim(), name_en: values.name_en.trim() || null },
      {
        onSuccess: onCreated,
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
      },
    );
  });

  const text = (field: keyof QuickBrandForm, ltr = false) => (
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
    // Its own form element: the dialog sits in a portal, outside the product form's DOM. React still
    // bubbles the submit through the component tree, so it is stopped here.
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
      {serverMessage ? (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm/6 text-destructive">
          {serverMessage}
        </p>
      ) : null}
      <DialogFooter>
        <Button type="button" variant="outline" className="h-11 rounded-lg px-4" disabled={save.isPending} onClick={onCancel}>
          {t("cancel")}
        </Button>
        <Button type="submit" className="h-11 rounded-lg px-5" disabled={save.isPending}>
          {save.isPending ? <LoaderCircle className="size-4.5 animate-spin" aria-hidden /> : null}
          {save.isPending ? t("saving") : t("create")}
        </Button>
      </DialogFooter>
    </form>
  );
}
