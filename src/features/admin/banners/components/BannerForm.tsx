"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { CalendarClock, ChevronDown, Images, Languages, Link2, Power } from "lucide-react";
import { GroupIcon, foldBodyClass, foldClass, foldSummaryClass } from "@/components/admin/GroupHead";
import { FormGroup, SwitchRow, formInputClass } from "@/components/admin/FormParts";
import { DateField } from "@/components/admin/DateField";
import { SaveBar, type SaveStatus } from "@/components/admin/SaveBar";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/admin/ui/field";
import { Input } from "@/components/admin/ui/input";
import { ProductPicker } from "@/features/admin/product-picker/ProductPicker";
import { ImageField } from "@/features/admin/uploads/components/ImageField";
import { useLeaveWarning } from "@/hooks/use-leave-warning";
import { adoptSaved } from "@/lib/adopt-saved";
import { ApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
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
  type BannerLinkType,
  type ImageFieldName,
  type LinkRefs,
} from "../schemas";
import { BannerPreview } from "./BannerPreview";
import { RefPicker, type RefOption } from "./RefPicker";

/** The banner's shapes in the store (BannerCarousel, owner 2026-12-22): computer 3:1, phone 16:9. */
const shapes = {
  desktop: { width: 3, height: 1, box: "aspect-3/1", size: "1920×640" },
  mobile: { width: 16, height: 9, box: "aspect-video", size: "1280×720" },
} as const;

const englishFields = ["image_desktop_en", "image_mobile_en"] as const satisfies readonly BannerFormField[];

/**
 * Create or edit a home banner (SRS §6.11), owner's design: the Arabic pictures in boxes the shape of
 * the banner (computer wide, phone tall) with the suggested size and a warning when a picture's shape
 * is off; the English pictures folded (optional: the Arabic ones are used when missing); where it
 * links to, with a search for the product, category or brand; a preview in a computer and a phone
 * frame; on / off; and the save bar fixed at the bottom. The browser asks before leaving with unsaved
 * changes. Pictures upload when picked; their paths are saved with the form. New: POST, then the
 * banner's page. Edit: PATCH with only what changed. A 422 shows under its field.
 */
export function BannerForm({ banner, refs, productName }: { banner?: AdminBanner; refs: LinkRefs; productName?: string | null }) {
  const t = useTranslations("Banners.form");
  const router = useRouter();
  const save = useSaveBanner(banner?.id);
  const ids = useId();
  const [serverMessage, setServerMessage] = useState<string | undefined>();
  const [saved, setSaved] = useState(false);
  const [refreshing, startRefresh] = useTransition();
  const [englishOpen, setEnglishOpen] = useState(false);
  const [shown, setShown] = useState<{ desktop?: string; mobile?: string }>({});

  const initial = banner ? bannerToForm(banner) : emptyBannerForm;
  const form = useForm<FormValues>({ resolver: zodResolver(bannerFormSchema), defaultValues: initial });
  const linkType = useWatch({ control: form.control, name: "link_type" });
  const busy = save.isPending || refreshing;
  const dirty = form.formState.isDirty;
  useLeaveWarning(dirty && !busy);

  const message = (field: BannerFormField) => {
    const error = form.formState.errors[field];
    if (!error?.message) return undefined;
    return [{ message: error.type === "server" ? error.message : t(`error.${error.message}` as Parameters<typeof t>[0]) }];
  };
  const id = (field: BannerFormField) => `${ids}-${field}`;
  const isEnglish = (field: string) => (englishFields as readonly string[]).includes(field);

  const submit = form.handleSubmit(
    (values) => {
      setServerMessage(undefined);
      setSaved(false);
      const fields = (Object.keys(values) as BannerFormField[]).filter((key) => !banner || values[key] !== initial[key]);
      if (banner && fields.length === 0) {
        setSaved(true);
        return;
      }

      const sent = structuredClone(form.getValues());
      save.mutate(formToInput(values, fields), {
        onSuccess: (result) =>
          startRefresh(() => {
            if (!banner) {
              router.push(bannerHref(result.id));
              return;
            }
            adoptSaved(form, bannerToForm(result), sent);
            setSaved(true);
            router.refresh();
          }),
        onError: (failure) => {
          const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
          let placed = false;
          for (const [field, messages] of Object.entries(apiError.fieldErrors)) {
            if (isBannerFormField(field) && messages[0]) {
              if (isEnglish(field)) setEnglishOpen(true);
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
    },
    (errors) => {
      if (Object.keys(errors).some(isEnglish)) setEnglishOpen(true);
    },
  );

  const status: SaveStatus = serverMessage
    ? { kind: "error", text: serverMessage }
    : saved && !dirty
      ? { kind: "saved", text: t("saved") }
      : undefined;

  const image = (field: ImageFieldName, shape: keyof typeof shapes, className?: string) => {
    const savedImage = banner?.images?.[imageKey[field]];
    const savedPath = banner?.[field];
    const arabic = field === "image_desktop_ar" || field === "image_mobile_ar";
    return (
      <Controller
        control={form.control}
        name={field}
        render={({ field: control }) => (
          <ImageField
            purpose="banner"
            label={t(field)}
            ratio={shapes[shape]}
            dropHint={false}
            className={className}
            saved={savedPath && savedImage ? { path: savedPath, url: savedImage.lg } : null}
            value={control.value}
            onChange={control.onChange}
            onSrc={arabic ? (url) => setShown((current) => (current[shape] === url ? current : { ...current, [shape]: url })) : undefined}
            error={message(field)?.[0]?.message}
          />
        )}
      />
    );
  };

  const categoryOptions: RefOption[] = refs.categories.flatMap((parent) => [
    { id: parent.id, name: parent.name_ar },
    ...(parent.children ?? []).map((child) => ({ id: child.id, name: child.name_ar, parent: parent.name_ar })),
  ]);
  const brandOptions: RefOption[] = refs.brands.map((brand) => ({ id: brand.id, name: brand.name_ar }));

  const text = (field: "alt_ar" | "alt_en", ltr = false) => (
    <Field data-invalid={!!message(field)}>
      <FieldLabel htmlFor={id(field)}>{t(field)}</FieldLabel>
      <Input
        id={id(field)}
        dir={ltr ? "ltr" : undefined}
        autoComplete="off"
        maxLength={255}
        placeholder={t(`placeholder.${field}`)}
        className={cn(formInputClass, ltr && "ph-arabic")}
        aria-invalid={!!message(field)}
        {...form.register(field)}
      />
      <FieldDescription>{t("altHint")}</FieldDescription>
      <FieldError errors={message(field)} />
    </Field>
  );

  const when = (field: "starts_at" | "ends_at") => (
    <Field data-invalid={!!message(field)}>
      <FieldLabel htmlFor={id(field)}>{t(field)}</FieldLabel>
      <Controller
        control={form.control}
        name={field}
        render={({ field: control }) => (
          <DateField id={id(field)} value={control.value} onChange={control.onChange} invalid={!!message(field)} placeholder={t(`${field}Placeholder`)} />
        )}
      />
      <FieldDescription>{t(`${field}Hint`)}</FieldDescription>
      <FieldError errors={message(field)} />
    </Field>
  );

  function chooseType(type: BannerLinkType) {
    if (type === linkType) return;
    form.setValue("link_type", type, { shouldDirty: true });
    // A new type starts with an empty target, unless it goes back to the saved one.
    form.setValue("link_target", type === initial.link_type ? initial.link_target : "", { shouldDirty: true });
    form.clearErrors(["link_type", "link_target"]);
  }

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="grid gap-4">
      <FormGroup icon={Images} title={t("group.ar")} hint={t("imagesHint")}>
        <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_12rem]">
          {image("image_desktop_ar", "desktop")}
          {image("image_mobile_ar", "mobile", "w-full max-w-48 sm:max-w-none")}
        </div>
        {text("alt_ar")}
      </FormGroup>

      <details
        open={englishOpen}
        onToggle={(event) => setEnglishOpen(event.currentTarget.open)}
        className={foldClass}
      >
        <summary className={foldSummaryClass}>
          <GroupIcon icon={Languages} />
          {t("group.enOptional")}
          <ChevronDown className="ms-auto size-4.5 text-muted-foreground transition-transform duration-200 group-open:rotate-180" aria-hidden />
        </summary>
        <div className={foldBodyClass}>
          <p className="text-sm text-soft-foreground">{t("enHint")}</p>
          <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_12rem]">
            {image("image_desktop_en", "desktop")}
            {image("image_mobile_en", "mobile", "w-full max-w-48 sm:max-w-none")}
          </div>
          {text("alt_en", true)}
        </div>
      </details>

      <FormGroup icon={Link2} title={t("group.link")} hint={t("linkHint")}>
        <Field data-invalid={!!message("link_type")}>
          <FieldLabel>{t("link_type")}</FieldLabel>
          <div role="radiogroup" aria-label={t("link_type")} className="flex flex-wrap gap-1.5">
            {linkTypes.map((type) => {
              const chosen = type === linkType;
              return (
                <button
                  key={type}
                  type="button"
                  role="radio"
                  aria-checked={chosen}
                  onClick={() => chooseType(type)}
                  className={cn(
                    "h-10 rounded-lg px-3.5 text-sm font-medium ring-1 transition-colors duration-200 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                    chosen ? "bg-sec-btn text-white ring-sec-btn" : "bg-card text-foreground ring-input hover:bg-muted",
                  )}
                >
                  {t(`linkType.${type}`)}
                </button>
              );
            })}
          </div>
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
              <Controller
                control={form.control}
                name="link_target"
                render={({ field }) => (
                  <RefPicker
                    id={id("link_target")}
                    options={linkType === "brand" ? brandOptions : categoryOptions}
                    value={field.value}
                    onChange={field.onChange}
                    invalid={!!message("link_target")}
                    placeholder={t(`search.${linkType}`)}
                  />
                )}
              />
            )}
            <FieldError errors={message("link_target")} />
          </Field>
        )}
      </FormGroup>

      <BannerPreview desktop={shown.desktop} mobile={shown.mobile} />

      <FormGroup icon={Power} title={t("group.state")}>
        <Controller
          control={form.control}
          name="is_active"
          render={({ field }) => (
            <SwitchRow
              label={t("is_active")}
              hint={t("activeHint")}
              on={t("activeOn")}
              off={t("activeOff")}
              checked={field.value}
              onChange={field.onChange}
            />
          )}
        />
        <FieldError errors={message("is_active")} />
      </FormGroup>

      <FormGroup icon={CalendarClock} title={t("group.schedule")} hint={t("scheduleHint")}>
        <div className="grid gap-4 sm:grid-cols-2">
          {when("starts_at")}
          {when("ends_at")}
        </div>
      </FormGroup>

      <SaveBar
        always
        dirty={dirty}
        busy={busy}
        status={status}
        onUndo={
          banner
            ? () => {
                form.reset(initial);
                setServerMessage(undefined);
              }
            : undefined
        }
        submitLabel={busy ? t("saving") : banner ? t("save") : t("create")}
        idleText={banner ? undefined : t("barHintNew")}
      />
    </form>
  );
}
