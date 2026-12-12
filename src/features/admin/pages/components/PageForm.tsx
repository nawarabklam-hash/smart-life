"use client";

import { useEffect, useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { CircleCheck, LoaderCircle } from "lucide-react";
import { FormGroup, formInputClass } from "@/components/admin/FormParts";
import { Button } from "@/components/admin/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/admin/ui/field";
import { Input } from "@/components/admin/ui/input";
import { Textarea } from "@/components/admin/ui/textarea";
import { RichTextEditor } from "@/features/admin/editor/components/RichTextEditor";
import { ApiError } from "@/lib/api/errors";
import { useSavePage } from "../hooks";
import {
  formToInput,
  isPageFormField,
  pageFormSchema,
  pageToForm,
  type AdminPage,
  type PageForm as FormValues,
  type PageFormField,
  type PageKey,
} from "../schemas";

/**
 * Edit one static page (SRS §6.11): title and content per language (Arabic required, English
 * optional), and the search engine title and description. Saved whole with PUT; the server cleans the
 * HTML and the editor then shows what it kept. Leaving with unsaved changes asks first.
 */
export function PageForm({ page, pageKey }: { page: AdminPage; pageKey: PageKey }) {
  const t = useTranslations("Pages.form");
  const router = useRouter();
  const save = useSavePage(pageKey);
  const ids = useId();
  const [serverMessage, setServerMessage] = useState<string | undefined>();
  const [saved, setSaved] = useState(false);
  const [refreshing, startRefresh] = useTransition();

  const form = useForm<FormValues>({ resolver: zodResolver(pageFormSchema), defaultValues: pageToForm(page) });
  const dirty = form.formState.isDirty;
  const busy = save.isPending || refreshing;

  // A long text is easy to lose: the browser asks before closing or reloading with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const message = (field: PageFormField) => {
    const error = form.formState.errors[field];
    if (!error?.message) return undefined;
    return [{ message: error.type === "server" ? error.message : t(`error.${error.message}` as Parameters<typeof t>[0]) }];
  };
  const id = (field: PageFormField) => `${ids}-${field}`;

  const submit = form.handleSubmit(
    (values) => {
      setServerMessage(undefined);
      setSaved(false);
      save.mutate(formToInput(values), {
        onSuccess: (result) =>
          startRefresh(() => {
            form.reset(pageToForm(result));
            setSaved(true);
            router.refresh();
          }),
        onError: (failure) => {
          const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
          let placed = false;
          for (const [field, messages] of Object.entries(apiError.fieldErrors)) {
            if (isPageFormField(field) && messages[0]) {
              form.setError(field, { type: "server", message: messages[0] }, { shouldFocus: !placed });
              placed = true;
            }
          }
          if (placed) return;
          setServerMessage(apiError.message || t("error.generic"));
          if (apiError.status === 401) startRefresh(() => router.refresh());
        },
      });
    },
    // The editors are not plain inputs: bring the first wrong field into view.
    (errors) => {
      const first = (Object.keys(pageFormSchema.shape) as PageFormField[]).find((field) => errors[field]);
      if (first) document.getElementById(id(first))?.scrollIntoView({ block: "center", behavior: "smooth" });
    },
  );

  const text = (field: PageFormField, options: { ltr?: boolean; max: number }) => (
    <Field data-invalid={!!message(field)}>
      <FieldLabel htmlFor={id(field)}>{t(field)}</FieldLabel>
      <Input
        placeholder={t(`placeholder.${field}` as Parameters<typeof t>[0])}
        id={id(field)}
        dir={options.ltr ? "ltr" : undefined}
        autoComplete="off"
        maxLength={options.max}
        className={formInputClass}
        aria-invalid={!!message(field)}
        {...form.register(field)}
      />
      <FieldError errors={message(field)} />
    </Field>
  );

  const longText = (field: PageFormField, options: { ltr?: boolean }) => (
    <Field data-invalid={!!message(field)}>
      <FieldLabel htmlFor={id(field)}>{t(field)}</FieldLabel>
      <Textarea
        placeholder={t(`placeholder.${field}` as Parameters<typeof t>[0])}
        id={id(field)}
        dir={options.ltr ? "ltr" : undefined}
        maxLength={500}
        rows={3}
        className="min-h-24 rounded-lg text-base md:text-base"
        aria-invalid={!!message(field)}
        {...form.register(field)}
      />
      <FieldError errors={message(field)} />
    </Field>
  );

  const content = (field: "content_ar" | "content_en", dir: "rtl" | "ltr") => (
    <Field data-invalid={!!message(field)}>
      {/* The editor is a contenteditable box, not an input: the label names it through aria-labelledby. */}
      <FieldLabel id={`${id(field)}-label`} htmlFor={id(field)}>
        {t(field)}
      </FieldLabel>
      <Controller
        control={form.control}
        name={field}
        render={({ field: control }) => (
          <RichTextEditor
            id={id(field)}
            value={control.value}
            onChange={(html) => {
              setSaved(false);
              control.onChange(html);
            }}
            dir={dir}
            placeholder={t(`${field}Placeholder`)}
            invalid={!!message(field)}
            labelledBy={`${id(field)}-label`}
          />
        )}
      />
      <FieldError errors={message(field)} />
    </Field>
  );

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="grid gap-4">
      <FormGroup title={t("group.ar")}>
        {text("title_ar", { max: 150 })}
        {content("content_ar", "rtl")}
      </FormGroup>

      <FormGroup title={t("group.en")} hint={t("enHint")}>
        {text("title_en", { ltr: true, max: 150 })}
        {content("content_en", "ltr")}
      </FormGroup>

      <FormGroup title={t("group.seo")} hint={t("seoHint")}>
        <div className="grid gap-4 sm:grid-cols-2">
          {text("seo_title_ar", { max: 255 })}
          {text("seo_title_en", { ltr: true, max: 255 })}
          {longText("seo_desc_ar", {})}
          {longText("seo_desc_en", { ltr: true })}
        </div>
        <FieldDescription>{t("seoEmpty")}</FieldDescription>
      </FormGroup>

      {serverMessage ? (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm/6 text-destructive">
          {serverMessage}
        </p>
      ) : null}
      {saved ? (
        <p role="status" className="flex items-center gap-2 rounded-lg bg-success-soft px-3 py-2.5 text-sm/6 font-medium text-success">
          <CircleCheck className="size-4.5 shrink-0" aria-hidden />
          {t("saved")}
        </p>
      ) : null}

      {/* Stays at the bottom of the screen while scrolling a long page, so saving is always in reach. */}
      <div className="sticky bottom-0 z-10 -mx-1 flex flex-wrap items-center justify-end gap-x-3 gap-y-2 bg-background/95 px-1 py-3 backdrop-blur">
        {dirty ? <span className="text-sm text-soft-foreground">{t("unsaved")}</span> : null}
        <Button type="submit" disabled={busy} className="h-11 w-full rounded-lg px-5 text-[0.9375rem] sm:w-auto">
          {busy ? <LoaderCircle className="size-4.5 animate-spin" aria-hidden /> : null}
          {busy ? t("saving") : t("save")}
        </Button>
      </div>
    </form>
  );
}
