"use client";

import { useId, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch, type FieldPath, type UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { ChevronDown, Clock, FileText, LayoutTemplate, Mail, Map as MapIcon, MapPin, MessageCircle, Phone, Search, Share2, TriangleAlert } from "lucide-react";
import { Counter, SEO_DESC_LIMIT, SEO_TITLE_LIMIT, formInputClass } from "@/components/admin/FormParts";
import { GroupHead, GroupIcon, foldBodyClass, foldClass, foldSummaryClass } from "@/components/admin/GroupHead";
import { LangSwitch, type Lang } from "@/components/admin/LangSwitch";
import { SaveBar, type SaveStatus } from "@/components/admin/SaveBar";
import { Button } from "@/components/admin/ui/button";
import { Checkbox } from "@/components/admin/ui/checkbox";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/admin/ui/field";
import { Input } from "@/components/admin/ui/input";
import { Textarea } from "@/components/admin/ui/textarea";
import { LazyRichTextEditor } from "@/features/admin/editor/components/LazyRichTextEditor";
import { ImageField } from "@/features/admin/uploads/components/ImageField";
import { useLeaveWarning } from "@/hooks/use-leave-warning";
import { adoptSaved } from "@/lib/adopt-saved";
import { ApiError } from "@/lib/api/errors";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useSavePage, useSaveStoreContact } from "../hooks";
import {
  contactFormSchema,
  contactToStore,
  formToInput,
  hasTemplate,
  isEmptyHtml,
  isPageFormField,
  pageFormSchema,
  pageToForm,
  socialNetworks,
  storeToContact,
  wordCount,
  type AdminPage,
  type ContactForm,
  type PageForm as FormValues,
  type PageFormField,
  type PageKey,
  type StoreSettings,
} from "../schemas";
import { FooterPreview, StatusCard } from "./PageSide";
import { SocialIcon } from "./SocialIcon";

const card = "grid min-w-0 gap-4 rounded-xl border border-line bg-card p-4 sm:p-5";
const contactFields = ["phone", "whatsapp", "email", "address_ar", "address_en", "hours_ar", "hours_en", "map_url"] as const;

/**
 * Edit one static page (SRS §6.11), owner's design: the content on the main side, one language at a
 * time ("عربي / English", an orange dot when the English is empty); on the side, the page's state,
 * and the search engine fields (folded, with counters and a Google preview).
 * The save bar stays at the bottom; leaving with unsaved changes asks first.
 *
 * Per page: "about" counts words and has its own hint; "warranty" and "terms" start from a ready
 * template (or a blank page) while their Arabic content is empty; "contact" puts the contact
 * information first (the store settings, owner only) with
 * a live footer preview, and its text is optional. The page itself is saved whole with PUT.
 */
export function PageForm({
  page,
  pageKey,
  store,
}: {
  page: AdminPage;
  pageKey: PageKey;
  /** The contact information: only for the contact page, and only for the owner. */
  store: StoreSettings | null;
}) {
  const t = useTranslations("Pages.form");
  const router = useRouter();
  const ids = useId();
  const savePage = useSavePage(pageKey);
  const saveContact = useSaveStoreContact();
  const [serverMessage, setServerMessage] = useState<string | undefined>();
  const [saved, setSaved] = useState(false);
  const [refreshing, startRefresh] = useTransition();
  const [lang, setLang] = useState<Lang>("ar");
  // The English editor is made when English is first opened, then kept.
  const [englishOpened, setEnglishOpened] = useState(false);
  if (lang === "en" && !englishOpened) setEnglishOpened(true);
  const [seoOpen, setSeoOpen] = useState(false);
  const isContact = pageKey === "contact";
  // A template page with no Arabic content shows the template card until a start is chosen.
  const [started, setStarted] = useState(!hasTemplate(pageKey) || !isEmptyHtml(page.content_ar));

  const initial = pageToForm(page);
  const form = useForm<FormValues>({ resolver: zodResolver(pageFormSchema), defaultValues: initial });
  const contactForm = useForm<ContactForm>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: store ? storeToContact(store) : undefined,
  });
  const values = useWatch({ control: form.control }) as FormValues;
  const contact = useWatch({ control: contactForm.control }) as ContactForm;

  const busy = savePage.isPending || saveContact.isPending || refreshing;
  const dirty = form.formState.isDirty || (store !== null && contactForm.formState.isDirty);
  useLeaveWarning(dirty && !busy);

  const message = (field: PageFormField) => {
    const error = form.formState.errors[field];
    if (!error?.message) return undefined;
    return [{ message: error.type === "server" ? error.message : t(`error.${error.message}` as Parameters<typeof t>[0]) }];
  };
  const contactMessage = (field: FieldPath<ContactForm>) => {
    const error = field.startsWith("social.")
      ? contactForm.formState.errors.social?.[field.slice(7) as (typeof socialNetworks)[number]]
      : contactForm.formState.errors[field as (typeof contactFields)[number]];
    if (!error?.message) return undefined;
    return [{ message: error.type === "server" ? error.message : t(`contact.error.${error.message}` as Parameters<typeof t>[0]) }];
  };
  const id = (field: string) => `${ids}-${field}`;

  // A wrong field in the hidden language or the folded SEO box brings it into view.
  function reveal(field: string) {
    if (field.startsWith("seo_")) setSeoOpen(true);
    else if (field.endsWith("_en")) setLang("en");
    else if (field.endsWith("_ar")) setLang("ar");
    window.setTimeout(() => document.getElementById(id(field))?.scrollIntoView({ block: "center", behavior: "smooth" }), 50);
  }

  async function submit() {
    setServerMessage(undefined);
    setSaved(false);
    const pageOk = await form.trigger();
    const contactOk = store ? await contactForm.trigger() : true;
    const current = structuredClone(form.getValues());
    let contentMissing = false;
    if (!isContact && isEmptyHtml(current.content_ar)) {
      form.setError("content_ar", { type: "client", message: "contentRequired" });
      contentMissing = true;
    }
    if (!pageOk || !contactOk || contentMissing) {
      const first = [...Object.keys(form.formState.errors), ...(contentMissing ? ["content_ar"] : [])][0];
      if (first) reveal(first);
      return;
    }

    let contactSaved = false;
    try {
      if (store && contactForm.formState.isDirty) {
        const sent = structuredClone(contactForm.getValues());
        const result = await saveContact.mutateAsync(contactToStore(sent));
        adoptSaved(contactForm, storeToContact(result), sent);
        contactSaved = true;
      }
      if (form.formState.isDirty) {
        const result = await savePage.mutateAsync(formToInput(current, pageKey));
        adoptSaved(form, pageToForm(result), current);
      }
      setSaved(true);
      startRefresh(() => router.refresh());
    } catch (failure) {
      const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
      // The contact information was saved and the page was not: "undo" needs the new saved values.
      if (contactSaved) startRefresh(() => router.refresh());
      let placed = false;
      for (const [field, messages] of Object.entries(apiError.fieldErrors)) {
        if (!messages[0]) continue;
        if (isPageFormField(field)) {
          form.setError(field, { type: "server", message: messages[0] });
          if (!placed) reveal(field);
          placed = true;
        } else if (store && ((contactFields as readonly string[]).includes(field) || field.startsWith("social."))) {
          // "Same as the phone": a WhatsApp error belongs to the phone field.
          const target = field === "whatsapp" && contactForm.getValues("sameAsPhone") ? "phone" : field;
          contactForm.setError(target as FieldPath<ContactForm>, { type: "server", message: messages[0] }, { shouldFocus: !placed });
          placed = true;
        }
      }
      if (placed) return;
      setServerMessage(apiError.message || t("error.generic"));
      if (apiError.status === 401) startRefresh(() => router.refresh());
    }
  }

  const status: SaveStatus = serverMessage
    ? { kind: "error", text: serverMessage }
    : saved && !dirty
      ? { kind: "saved", text: t("saved") }
      : undefined;

  // An empty page stays out of the store even when switched on (REQ13 11): the contact page counts its number.
  const empty = isEmptyHtml(page.content_ar) && !page.image_path && !(isContact && Boolean(store?.phone || store?.whatsapp));

  const title = (field: "title_ar" | "title_en") => (
    <Field data-invalid={!!message(field)}>
      <FieldLabel htmlFor={id(field)}>{t(field)}</FieldLabel>
      <Input
        placeholder={t(`placeholder.${field}`)}
        id={id(field)}
        dir={field === "title_en" ? "ltr" : undefined}
        autoComplete="off"
        maxLength={150}
        className={cn(formInputClass, field === "title_en" && "ph-arabic")}
        aria-invalid={!!message(field)}
        {...form.register(field)}
      />
      <FieldError errors={message(field)} />
    </Field>
  );

  const editor = (field: "content_ar" | "content_en") => {
    const placeholder = pageKey === "about" && field === "content_ar" ? t("aboutPlaceholder") : t(`${field}Placeholder`);
    return (
      <Field data-invalid={!!message(field)}>
        <FieldLabel id={`${id(field)}-label`} htmlFor={id(field)}>
          {t(field)}
        </FieldLabel>
        <Controller
          control={form.control}
          name={field}
          render={({ field: control }) => (
            <LazyRichTextEditor
              id={id(field)}
              value={control.value}
              onChange={(html) => {
                setSaved(false);
                control.onChange(html);
              }}
              dir={field === "content_en" ? "ltr" : "rtl"}
              placeholder={placeholder}
              invalid={!!message(field)}
              labelledBy={`${id(field)}-label`}
            />
          )}
        />
        {pageKey === "about" ? (
          <p className="text-end text-xs text-soft-foreground tabular-nums">{t("wordCount", { count: wordCount(values[field] ?? "") })}</p>
        ) : null}
        {field === "content_en" ? <FieldDescription>{t("enHint")}</FieldDescription> : null}
        <FieldError errors={message(field)} />
      </Field>
    );
  };

  // Both languages stay in the form (hidden, not removed), so nothing typed is lost when switching.
  const languages = (
    <>
      <div className={lang === "ar" ? "grid gap-4" : "hidden"}>
        {title("title_ar")}
        {editor("content_ar")}
      </div>
      <div className={lang === "en" ? "grid gap-4" : "hidden"}>
        {title("title_en")}
        {englishOpened ? editor("content_en") : null}
      </div>
    </>
  );

  const langSwitch = (
    <LangSwitch
      lang={lang}
      onChange={setLang}
      label={t("lang.label")}
      names={{ ar: t("lang.ar"), en: t("lang.en") }}
      missing={isEmptyHtml(values.content_en) ? { lang: "en", label: t("lang.enMissing") } : undefined}
    />
  );

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (!busy) void submit();
      }}
      className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
    >
      <div className="grid min-w-0 gap-5">
        {isContact && store ? (
          <ContactCard form={contactForm} message={contactMessage} id={id} />
        ) : isContact ? (
          <p className="rounded-xl bg-info-soft px-4 py-3 text-sm/6 text-info">{t("contact.ownerOnly")}</p>
        ) : null}

        {!started && hasTemplate(pageKey) ? (
          <TemplateCard
            pageKey={pageKey}
            onUse={(ar, en) => {
              form.setValue("content_ar", ar, { shouldDirty: true });
              form.setValue("content_en", en, { shouldDirty: true });
              setStarted(true);
            }}
            onBlank={() => setStarted(true)}
          />
        ) : (
          <section className={card} aria-labelledby={id("content")}>
            <GroupHead
              icon={FileText}
              id={id("content")}
              title={isContact ? t("group.extra") : t("group.content")}
              side={langSwitch}
            />
            {languages}
            {pageKey === "about" ? (
              <Controller
                control={form.control}
                name="image_path"
                render={({ field }) => (
                  <ImageField
                    purpose="page"
                    label={t("image")}
                    hint={t("imageHint")}
                    saved={page.image_path && page.image ? { path: page.image_path, url: page.image.lg } : null}
                    value={field.value}
                    onChange={(path) => {
                      setSaved(false);
                      field.onChange(path);
                    }}
                    error={message("image_path")?.[0]?.message}
                  />
                )}
              />
            ) : null}
          </section>
        )}
      </div>

      <aside className="grid min-w-0 gap-5">
        {isContact && store ? <FooterPreview contact={contact} /> : null}
        <StatusCard
          control={form.control}
          empty={empty}
          contact={isContact}
          updated={page.updated_at ? formatDateTime(page.updated_at) : undefined}
          updatedBy={page.updated_by?.name ?? undefined}
        />
        <details open={seoOpen} onToggle={(event) => setSeoOpen(event.currentTarget.open)} className={foldClass}>
          <summary className={foldSummaryClass}>
            <GroupIcon icon={Search} />
            {t("group.seo")}
            <ChevronDown className="ms-auto size-4.5 text-muted-foreground transition-transform duration-200 group-open:rotate-180" aria-hidden />
          </summary>
          <div className={foldBodyClass}>
            <p className="text-sm text-soft-foreground">{t("seoHint")}</p>
            <SeoField form={form} field="seo_title_ar" limit={SEO_TITLE_LIMIT} id={id} message={message} />
            <SeoField form={form} field="seo_desc_ar" limit={SEO_DESC_LIMIT} id={id} message={message} long />
            <SeoField form={form} field="seo_title_en" limit={SEO_TITLE_LIMIT} id={id} message={message} />
            <SeoField form={form} field="seo_desc_en" limit={SEO_DESC_LIMIT} id={id} message={message} long />
            <GooglePreview
              title={values.seo_title_ar?.trim() || values.title_ar?.trim() || ""}
              description={values.seo_desc_ar?.trim() ?? ""}
            />
            <FieldDescription>{t("seoEmpty")}</FieldDescription>
          </div>
        </details>
      </aside>

      <SaveBar
        always
        className="lg:col-span-2"
        dirty={dirty}
        busy={busy}
        status={status}
        onUndo={() => {
          form.reset(initial);
          if (store) contactForm.reset(storeToContact(store));
          setServerMessage(undefined);
          setStarted(!hasTemplate(pageKey) || !isEmptyHtml(page.content_ar));
        }}
        submitLabel={busy ? t("saving") : t("save")}
      />
    </form>
  );
}

/** "Start from a ready template" (warranty and terms): use it, or open a blank editor. */
function TemplateCard({ pageKey, onUse, onBlank }: { pageKey: "warranty" | "terms"; onUse: (ar: string, en: string) => void; onBlank: () => void }) {
  const t = useTranslations("Pages.form.template");
  const tPages = useTranslations("Pages");
  return (
    <div className="grid gap-3">
      <section className="grid justify-items-center gap-3 rounded-xl border-[1.5px] border-dashed border-sec-solid/60 bg-card px-5 py-8 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-sec-tint text-sec-solid">
          <LayoutTemplate className="size-7" aria-hidden />
        </span>
        <h2 className="text-base font-semibold text-title">{t("title")}</h2>
        <p className="max-w-md text-sm/6 text-soft-foreground">{t(pageKey)}</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button
            type="button"
            className="h-10 rounded-lg px-4"
            onClick={() => onUse(tPages.raw(`templates.${pageKey}.ar`) as string, tPages.raw(`templates.${pageKey}.en`) as string)}
          >
            {t("use")}
          </Button>
          <Button type="button" variant="outline" className="h-10 rounded-lg px-4" onClick={onBlank}>
            {t("blank")}
          </Button>
        </div>
      </section>
      <p className="flex items-start gap-2 rounded-lg bg-warning-soft px-3 py-2 text-[0.8125rem] font-medium text-warning">
        <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
        {t("legal")}
      </p>
    </div>
  );
}

type Message = { message: string }[] | undefined;

/** "Contact information" (contact page, owner only): one set for both languages, but the address. */
function ContactCard({
  form,
  message,
  id,
}: {
  form: UseFormReturn<ContactForm>;
  message: (field: FieldPath<ContactForm>) => Message;
  id: (field: string) => string;
}) {
  const t = useTranslations("Pages.form.contact");
  const tNetworks = useTranslations("Settings.store.networks");
  const same = useWatch({ control: form.control, name: "sameAsPhone" });

  const text = (
    field: (typeof contactFields)[number],
    options: { icon?: ReactNode; ltr?: boolean; inputMode?: "tel" | "numeric" | "email"; max: number; children?: ReactNode },
  ) => (
    <Field data-invalid={!!message(field)}>
      <FieldLabel htmlFor={id(field)} className="flex items-center gap-1.5">
        {options.icon}
        {t(field)}
      </FieldLabel>
      <Input
        id={id(field)}
        placeholder={t(`placeholder.${field}`)}
        dir={options.ltr ? "ltr" : undefined}
        inputMode={options.inputMode}
        autoComplete="off"
        maxLength={options.max}
        className={cn(formInputClass, options.ltr && "ph-arabic")}
        aria-invalid={!!message(field)}
        {...form.register(field)}
      />
      {options.children}
      <FieldError errors={message(field)} />
    </Field>
  );

  const iconClass = "size-4 text-sec-solid";
  return (
    <section className={card} aria-labelledby={id("contact")}>
      <GroupHead icon={Phone} id={id("contact")} title={t("title")} hint={t("hint")} />
      <div className="grid gap-4 sm:grid-cols-2">
        {text("phone", { icon: <Phone className={iconClass} aria-hidden />, ltr: true, inputMode: "tel", max: 30 })}
        <div className="grid content-start gap-2">
          {same ? (
            <Field>
              <span className="flex items-center gap-1.5 text-sm font-medium">
                <MessageCircle className={iconClass} aria-hidden />
                {t("whatsapp")}
              </span>
            </Field>
          ) : (
            text("whatsapp", { icon: <MessageCircle className={iconClass} aria-hidden />, ltr: true, inputMode: "numeric", max: 15 })
          )}
          <label className="flex min-h-9 cursor-pointer items-center gap-2 text-sm">
            <Controller
              control={form.control}
              name="sameAsPhone"
              render={({ field }) => <Checkbox checked={field.value} onCheckedChange={(value) => field.onChange(value === true)} className="size-5" />}
            />
            {t("sameAsPhone")}
          </label>
        </div>
      </div>
      {text("email", { icon: <Mail className={iconClass} aria-hidden />, ltr: true, inputMode: "email", max: 190 })}
      <div className="grid gap-4 sm:grid-cols-2">
        {text("address_ar", { icon: <MapPin className={iconClass} aria-hidden />, max: 255 })}
        {text("address_en", { icon: <MapPin className={iconClass} aria-hidden />, ltr: true, max: 255 })}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {text("hours_ar", { icon: <Clock className={iconClass} aria-hidden />, max: 255 })}
        {text("hours_en", { icon: <Clock className={iconClass} aria-hidden />, ltr: true, max: 255 })}
      </div>
      {text("map_url", {
        icon: <MapIcon className={iconClass} aria-hidden />,
        ltr: true,
        max: 500,
        children: <FieldDescription>{t("mapUrlHint")}</FieldDescription>,
      })}
      <fieldset className="grid gap-3">
        <legend className="mb-2 flex items-center gap-1.5 text-sm font-medium">
          <Share2 className={iconClass} aria-hidden />
          {t("social")}
        </legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {socialNetworks.map((network) => {
            const field = `social.${network}` as const;
            return (
              <Field key={network} data-invalid={!!message(field)}>
                <FieldLabel htmlFor={id(field)} className="flex items-center gap-1.5">
                  <SocialIcon network={network} className="size-4 text-sec-solid" />
                  {tNetworks(network)}
                </FieldLabel>
                <Input
                  id={id(field)}
                  dir="ltr"
                  type="url"
                  inputMode="url"
                  autoComplete="off"
                  maxLength={255}
                  placeholder="https://"
                  className={formInputClass}
                  aria-invalid={!!message(field)}
                  {...form.register(field)}
                />
                <FieldError errors={message(field)} />
              </Field>
            );
          })}
        </div>
      </fieldset>
    </section>
  );
}

/** A search engine field with its length counter (owner's limits: title 60, description 160). */
function SeoField({
  form,
  field,
  limit,
  id,
  message,
  long = false,
}: {
  form: UseFormReturn<FormValues>;
  field: "seo_title_ar" | "seo_title_en" | "seo_desc_ar" | "seo_desc_en";
  limit: number;
  id: (field: string) => string;
  message: (field: PageFormField) => Message;
  long?: boolean;
}) {
  const t = useTranslations("Pages.form");
  const value = useWatch({ control: form.control, name: field }) ?? "";
  const ltr = field.endsWith("_en");
  const shared = {
    id: id(field),
    placeholder: t(`placeholder.${field}`),
    dir: ltr ? "ltr" : undefined,
    "aria-invalid": !!message(field),
  } as const;
  return (
    <Field data-invalid={!!message(field)}>
      <div className="flex items-baseline justify-between gap-2">
        <FieldLabel htmlFor={id(field)}>{t(field)}</FieldLabel>
        <Counter value={value} limit={limit} />
      </div>
      {long ? (
        <Textarea {...shared} maxLength={500} rows={3} className={cn("min-h-20 rounded-lg text-base md:text-base", ltr && "ph-arabic")} {...form.register(field)} />
      ) : (
        <Input {...shared} autoComplete="off" maxLength={255} className={cn(formInputClass, ltr && "ph-arabic")} {...form.register(field)} />
      )}
      <FieldError errors={message(field)} />
    </Field>
  );
}

/** Roughly how Google shows the Arabic page: title and description (no link line: owner, 2026-12-14). */
function GooglePreview({ title, description }: { title: string; description: string }) {
  const t = useTranslations("Pages.form");
  return (
    <div className="grid gap-1 rounded-lg bg-muted/60 p-3">
      <p className="text-xs font-medium text-soft-foreground">{t("googlePreview")}</p>
      <p className="line-clamp-1 text-base text-info">{title}</p>
      {description ? <p className="line-clamp-2 text-[0.8125rem] text-chip-ink">{description}</p> : null}
    </div>
  );
}
