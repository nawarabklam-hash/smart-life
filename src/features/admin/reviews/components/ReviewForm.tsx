"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { Images, MapPin, MessageSquareQuote, Power, ShieldCheck } from "lucide-react";
import { FormGroup, SwitchRow, formInputClass } from "@/components/admin/FormParts";
import { SaveBar, type SaveStatus } from "@/components/admin/SaveBar";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/admin/ui/field";
import { Input } from "@/components/admin/ui/input";
import { Textarea } from "@/components/admin/ui/textarea";
import { ProductPicker } from "@/features/admin/product-picker/ProductPicker";
import { ImageField } from "@/features/admin/uploads/components/ImageField";
import { useLeaveWarning } from "@/hooks/use-leave-warning";
import { adoptSaved } from "@/lib/adopt-saved";
import { ApiError } from "@/lib/api/errors";
import { useSaveReview } from "../hooks";
import {
  emptyReviewForm,
  formToInput,
  isReviewFormField,
  reviewFormSchema,
  reviewHref,
  reviewToForm,
  type AdminReview,
  type ReviewForm as FormValues,
  type ReviewFormField,
} from "../schemas";

/**
 * Create or edit a customer review (owner, 2026-12-30): a picture (usually a chat screenshot), a text,
 * or both, with the customer's name, city and the product they bought if wanted. By the picture, a reminder to hide the customer's
 * number and photo and to ask them first. New: POST, then the review's page. Edit: PATCH with only
 * what changed. A 422 shows under its field.
 */
export function ReviewForm({ review }: { review?: AdminReview }) {
  const t = useTranslations("Reviews.form");
  const router = useRouter();
  const save = useSaveReview(review?.id);
  const ids = useId();
  const [serverMessage, setServerMessage] = useState<string | undefined>();
  const [saved, setSaved] = useState(false);
  const [refreshing, startRefresh] = useTransition();

  const initial = review ? reviewToForm(review) : emptyReviewForm;
  const form = useForm<FormValues>({ resolver: zodResolver(reviewFormSchema), defaultValues: initial });
  const length = useWatch({ control: form.control, name: "text" }).length;
  const busy = save.isPending || refreshing;
  const dirty = form.formState.isDirty;
  useLeaveWarning(dirty && !busy);

  const message = (field: ReviewFormField) => {
    const error = form.formState.errors[field];
    if (!error?.message) return undefined;
    return [{ message: error.type === "server" ? error.message : t(`error.${error.message}` as Parameters<typeof t>[0]) }];
  };
  const id = (field: ReviewFormField) => `${ids}-${field}`;

  const submit = form.handleSubmit((values) => {
    setServerMessage(undefined);
    setSaved(false);
    const fields = (Object.keys(values) as ReviewFormField[]).filter((key) => !review || values[key] !== initial[key]);
    if (review && fields.length === 0) {
      setSaved(true);
      return;
    }

    const sent = structuredClone(form.getValues());
    save.mutate(formToInput(values, fields), {
      onSuccess: (result) =>
        startRefresh(() => {
          if (!review) {
            router.push(reviewHref(result.id));
            return;
          }
          adoptSaved(form, reviewToForm(result), sent);
          setSaved(true);
          router.refresh();
        }),
      onError: (failure) => {
        const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
        let placed = false;
        for (const [field, messages] of Object.entries(apiError.fieldErrors)) {
          if (isReviewFormField(field) && messages[0]) {
            form.setError(field, { type: "server", message: messages[0] }, { shouldFocus: !placed });
            placed = true;
          }
        }
        if (placed) return;
        setServerMessage(apiError.message || t("error.generic"));
        // A lost session or a deleted review: reloading shows the login or not-found page.
        if (apiError.status === 401 || apiError.status === 404) startRefresh(() => router.refresh());
      },
    });
  });

  const status: SaveStatus = serverMessage
    ? { kind: "error", text: serverMessage }
    : saved && !dirty
      ? { kind: "saved", text: t("saved") }
      : undefined;

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="grid gap-4">
      <FormGroup icon={Images} title={t("group.image")} hint={t("imageHint")}>
        <Controller
          control={form.control}
          name="image_path"
          render={({ field }) => (
            <ImageField
              purpose="testimonial"
              label={t("image_path")}
              pasteAnywhere
              saved={review?.image_path && review.image ? { path: review.image_path, url: review.image.md } : null}
              value={field.value}
              onChange={(path) => {
                field.onChange(path);
                if (path) form.clearErrors("text"); // a picture alone is enough
              }}
              error={message("image_path")?.[0]?.message}
            />
          )}
        />
        <p className="flex items-start gap-2 rounded-lg bg-warning-soft px-3 py-2 text-[0.8125rem]/6 font-medium text-warning">
          <ShieldCheck className="mt-1 size-4 shrink-0" aria-hidden />
          {t("privacy")}
        </p>
      </FormGroup>

      <FormGroup icon={MessageSquareQuote} title={t("group.text")} hint={t("textHint")}>
        <Field data-invalid={!!message("text")}>
          <FieldLabel htmlFor={id("text")}>{t("text")}</FieldLabel>
          <Textarea
            id={id("text")}
            dir="auto"
            maxLength={600}
            placeholder={t("placeholder.text")}
            className="min-h-28 text-base md:text-base"
            aria-invalid={!!message("text")}
            {...form.register("text")}
          />
          <FieldDescription>
            <bdi dir="ltr" className="tabular-nums">{length} / 600</bdi>
          </FieldDescription>
          <FieldError errors={message("text")} />
        </Field>
        <Field data-invalid={!!message("name")}>
          <FieldLabel htmlFor={id("name")}>{t("name")}</FieldLabel>
          <Input
            id={id("name")}
            dir="auto"
            autoComplete="off"
            maxLength={60}
            placeholder={t("placeholder.name")}
            className={formInputClass}
            aria-invalid={!!message("name")}
            {...form.register("name")}
          />
          <FieldDescription>{t("nameHint")}</FieldDescription>
          <FieldError errors={message("name")} />
        </Field>
      </FormGroup>

      <FormGroup icon={MapPin} title={t("group.customer")} hint={t("customerHint")}>
        <Field data-invalid={!!message("city")}>
          <FieldLabel htmlFor={id("city")}>{t("city")}</FieldLabel>
          <Input
            id={id("city")}
            dir="auto"
            autoComplete="off"
            maxLength={60}
            placeholder={t("placeholder.city")}
            className={formInputClass}
            aria-invalid={!!message("city")}
            {...form.register("city")}
          />
          <FieldError errors={message("city")} />
        </Field>
        <Field data-invalid={!!message("product_id")}>
          <FieldLabel htmlFor={id("product_id")}>{t("product_id")}</FieldLabel>
          <Controller
            control={form.control}
            name="product_id"
            render={({ field }) => (
              <ProductPicker
                id={id("product_id")}
                value={field.value}
                initialName={review?.product?.name}
                onChange={field.onChange}
                invalid={!!message("product_id")}
              />
            )}
          />
          <FieldDescription>{t("productHint")}</FieldDescription>
          <FieldError errors={message("product_id")} />
        </Field>
      </FormGroup>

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

      <SaveBar
        always
        dirty={dirty}
        busy={busy}
        status={status}
        onUndo={
          review
            ? () => {
                form.reset(initial);
                setServerMessage(undefined);
              }
            : undefined
        }
        submitLabel={busy ? t("saving") : review ? t("save") : t("create")}
        idleText={review ? undefined : t("barHintNew")}
      />
    </form>
  );
}
