"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { CircleCheck, LoaderCircle } from "lucide-react";
import { CheckRow, FormGroup, formInputClass } from "@/components/admin/FormParts";
import { Button } from "@/components/admin/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/admin/ui/field";
import { Input } from "@/components/admin/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/admin/ui/native-select";
import { ImageField } from "@/features/admin/uploads/components/ImageField";
import { ApiError } from "@/lib/api/errors";
import { useSaveBanner } from "../hooks";
import {
  bannerFormSchema,
  bannerHref,
  bannerToForm,
  emptyBannerForm,
  formToInput,
  imageKey,
  isBannerFormField,
  linkTypes,
  type AdminBanner,
  type BannerForm as FormValues,
  type BannerFormField,
  type ImageFieldName,
  type LinkRefs,
} from "../schemas";
import { ProductPicker } from "./ProductPicker";

const selectClass = "w-full [&_select]:h-11 [&_select]:rounded-lg [&_select]:text-base";

/**
 * Create or edit a home banner (SRS §6.11): a desktop and a phone image per language (Arabic
 * required, English optional: the Arabic ones are used when missing), where it links to, and on / off.
 * Images upload when picked; their paths are saved with the form. New: POST, then the banner's page.
 * Edit: PATCH with only what changed. A 422 shows under its field.
 */
export function BannerForm({ banner, refs, productName }: { banner?: AdminBanner; refs: LinkRefs; productName?: string | null }) {
  const t = useTranslations("Banners.form");
  const router = useRouter();
  const save = useSaveBanner(banner?.id);
  const ids = useId();
  const [serverMessage, setServerMessage] = useState<string | undefined>();
  const [saved, setSaved] = useState(false);
  const [refreshing, startRefresh] = useTransition();

  const initial = banner ? bannerToForm(banner) : emptyBannerForm;
  const form = useForm<FormValues>({ resolver: zodResolver(bannerFormSchema), defaultValues: initial });
  const linkType = useWatch({ control: form.control, name: "link_type" });
  const busy = save.isPending || refreshing;

  const message = (field: BannerFormField) => {
    const error = form.formState.errors[field];
    if (!error?.message) return undefined;
    return [{ message: error.type === "server" ? error.message : t(`error.${error.message}` as Parameters<typeof t>[0]) }];
  };
  const id = (field: BannerFormField) => `${ids}-${field}`;

  const submit = form.handleSubmit((values) => {
    setServerMessage(undefined);
    setSaved(false);
    const fields = (Object.keys(values) as BannerFormField[]).filter((key) => !banner || values[key] !== initial[key]);
    if (banner && fields.length === 0) {
      setSaved(true);
      return;
    }

    save.mutate(formToInput(values, fields), {
      onSuccess: (result) =>
        startRefresh(() => {
          if (!banner) {
            router.push(bannerHref(result.id));
            return;
          }
          form.reset(bannerToForm(result));
          setSaved(true);
          router.refresh();
        }),
      onError: (failure) => {
        const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
        let placed = false;
        for (const [field, messages] of Object.entries(apiError.fieldErrors)) {
          if (isBannerFormField(field) && messages[0]) {
            form.setError(field, { type: "server", message: messages[0] }, { shouldFocus: !placed });
            placed = true;
          }
        }
        if (placed) return;
        setServerMessage(apiError.message || t("error.generic"));
        // A lost session or a deleted banner: reloading shows the login or not-found page.
        if (apiError.status === 401 || apiError.status === 404) startRefresh(() => router.refresh());
      },
    });
  });

  const image = (field: ImageFieldName, hint: string) => {
    const savedImage = banner?.images?.[imageKey[field]];
    const savedPath = banner?.[field];
    return (
      <Controller
        control={form.control}
        name={field}
        render={({ field: control }) => (
          <ImageField
            purpose="banner"
            label={t(field)}
            hint={hint}
            saved={savedPath && savedImage ? { path: savedPath, url: savedImage.md } : null}
            value={control.value}
            onChange={control.onChange}
            error={message(field)?.[0]?.message}
          />
        )}
      />
    );
  };

  const options = (items: { id: number; name_ar: string }[]) =>
    items.map((item) => (
      <NativeSelectOption key={item.id} value={String(item.id)}>
        {item.name_ar}
      </NativeSelectOption>
    ));

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="grid gap-4">
      <FormGroup title={t("group.ar")} hint={t("arHint")}>
        <div className="grid gap-5 sm:grid-cols-2">
          {image("image_desktop_ar", t("desktopHint"))}
          {image("image_mobile_ar", t("mobileHint"))}
        </div>
      </FormGroup>

      <FormGroup title={t("group.en")} hint={t("enHint")}>
        <div className="grid gap-5 sm:grid-cols-2">
          {image("image_desktop_en", t("desktopHint"))}
          {image("image_mobile_en", t("mobileHint"))}
        </div>
      </FormGroup>

      <FormGroup title={t("group.link")} hint={t("linkHint")}>
        <Field data-invalid={!!message("link_type")}>
          <FieldLabel htmlFor={id("link_type")}>{t("link_type")}</FieldLabel>
          <NativeSelect
            id={id("link_type")}
            className={selectClass}
            {...form.register("link_type", {
              // A new type starts with an empty target, unless it goes back to the saved one.
              onChange: (event: React.ChangeEvent<HTMLSelectElement>) => {
                form.setValue("link_target", event.target.value === initial.link_type ? initial.link_target : "");
                form.clearErrors("link_target");
              },
            })}
          >
            {linkTypes.map((type) => (
              <NativeSelectOption key={type} value={type}>
                {t(`linkType.${type}`)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <FieldError errors={message("link_type")} />
        </Field>

        {linkType === "none" ? null : (
          <Field data-invalid={!!message("link_target")}>
            <FieldLabel htmlFor={id("link_target")}>{t(`target.${linkType}`)}</FieldLabel>
            {linkType === "product" ? (
              <Controller
                control={form.control}
                name="link_target"
                render={({ field }) => (
                  <ProductPicker
                    id={id("link_target")}
                    value={field.value}
                    initialName={banner?.link_type === "product" && field.value === initial.link_target ? productName : undefined}
                    onChange={field.onChange}
                    invalid={!!message("link_target")}
                  />
                )}
              />
            ) : linkType === "url" ? (
              <>
                <Input
                  id={id("link_target")}
                  type="url"
                  dir="ltr"
                  inputMode="url"
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  maxLength={255}
                  placeholder="https://"
                  className={formInputClass}
                  aria-invalid={!!message("link_target")}
                  {...form.register("link_target")}
                />
                <FieldDescription>{t("urlHint")}</FieldDescription>
              </>
            ) : (
              <NativeSelect
                id={id("link_target")}
                className={selectClass}
                aria-invalid={!!message("link_target")}
                {...form.register("link_target")}
              >
                <NativeSelectOption value="">{t(`pick.${linkType}`)}</NativeSelectOption>
                {linkType === "brand"
                  ? options(refs.brands)
                  : refs.categories.flatMap((parent) => [
                      <NativeSelectOption key={parent.id} value={String(parent.id)}>
                        {parent.name_ar}
                      </NativeSelectOption>,
                      ...(parent.children ?? []).map((child) => (
                        <NativeSelectOption key={child.id} value={String(child.id)}>
                          {`— ${child.name_ar}`}
                        </NativeSelectOption>
                      )),
                    ])}
              </NativeSelect>
            )}
            <FieldError errors={message("link_target")} />
          </Field>
        )}
      </FormGroup>

      <FormGroup title={t("group.state")}>
        <Controller
          control={form.control}
          name="is_active"
          render={({ field }) => <CheckRow label={t("is_active")} hint={t("activeHint")} checked={field.value} onChange={field.onChange} />}
        />
        <FieldError errors={message("is_active")} />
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

      <div className="flex justify-end">
        <Button type="submit" disabled={busy} className="h-11 w-full rounded-lg px-5 text-[0.9375rem] sm:w-auto">
          {busy ? <LoaderCircle className="size-4.5 animate-spin" aria-hidden /> : null}
          {busy ? t("saving") : banner ? t("save") : t("create")}
        </Button>
      </div>
    </form>
  );
}
