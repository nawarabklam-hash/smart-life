"use client";

import { useId, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Controller, useFieldArray, useForm, useWatch, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { CalendarClock, MessagesSquare, MoveHorizontal, Palette, Plus, Power, Tag, Trash2, TriangleAlert } from "lucide-react";
import { DateField } from "@/components/admin/DateField";
import { FormGroup, Required, SwitchRow, formInputClass } from "@/components/admin/FormParts";
import { SaveBar, type SaveStatus } from "@/components/admin/SaveBar";
import { SortableList } from "@/components/admin/SortableList";
import { Button } from "@/components/admin/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/admin/ui/field";
import { Input } from "@/components/admin/ui/input";
import { useLeaveWarning } from "@/hooks/use-leave-warning";
import { adoptSaved } from "@/lib/adopt-saved";
import { announcementLimits as limits, contrastRatio, isHexColor, type AnnouncementSettings } from "@/lib/announcement";
import { ApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import { useSaveAnnouncement } from "../hooks";
import { announcementFormSchema, formToSettings, isAnnouncementField, settingsToForm, type AnnouncementForm as FormValues } from "../schemas";
import { AnnouncementPreview } from "./AnnouncementPreview";

type Path = FieldPath<FormValues>;
const directions = ["to_right", "to_left"] as const;

/**
 * The announcement bar's settings (owner, 2026-12-30), under a live preview of the bar: on / off,
 * the messages (add, edit, remove, drag to sort, an optional link), the badge, the colours with a
 * warning when they are hard to read, the movement, and the days it shows. Nothing reaches the store
 * before "save"; the browser asks before leaving with unsaved changes. A 422 shows under its field.
 */
export function AnnouncementForm({ settings }: { settings: AnnouncementSettings }) {
  const t = useTranslations("Announcement");
  const router = useRouter();
  const ids = useId();
  const save = useSaveAnnouncement();
  const [status, setStatus] = useState<SaveStatus>();
  const [refreshing, startRefresh] = useTransition();

  const form = useForm<FormValues>({ resolver: zodResolver(announcementFormSchema), defaultValues: settingsToForm(settings) });
  const { control, register } = form;
  const messages = useFieldArray({ control, name: "messages", keyName: "rowKey" });
  const values = useWatch({ control }) as FormValues;
  const dirty = form.formState.isDirty;
  const busy = save.isPending || refreshing;
  useLeaveWarning(dirty && !busy);

  const id = (path: string) => `${ids}-${path}`;
  const message = (path: Path) => {
    const { error } = form.getFieldState(path, form.formState);
    if (!error?.message) return undefined;
    return [{ message: error.type === "server" ? error.message : t(`error.${error.message}` as Parameters<typeof t>[0]) }];
  };

  const submit = form.handleSubmit((next) => {
    setStatus(undefined);
    const sent = structuredClone(form.getValues());
    save.mutate(formToSettings(next), {
      onSuccess: (result) => {
        const saved = settingsToForm(result);
        // Nothing typed while it was saving: take the server's values as they are.
        if (JSON.stringify(form.getValues()) === JSON.stringify(sent)) form.reset(saved);
        else adoptSaved(form, saved, sent);
        setStatus({ kind: "saved", text: t("saved") });
        startRefresh(() => router.refresh());
      },
      onError: (failure) => {
        const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
        const fields = Object.entries(apiError.fieldErrors).filter(([field, texts]) => texts[0] && isAnnouncementField(next, field));
        fields.forEach(([field, texts], index) => form.setError(field as Path, { type: "server", message: texts[0] }, { shouldFocus: index === 0 }));
        setStatus({ kind: "error", text: fields.length > 0 ? t("error.fields") : apiError.message || t("error.generic") });
        // A lost session: reloading shows the sign-in page.
        if (apiError.status === 401) startRefresh(() => router.refresh());
      },
    });
  }, () => setStatus({ kind: "error", text: t("error.fields") }));

  const field = (path: Path, label: ReactNode, input: ReactNode, hint?: string) => (
    <Field data-invalid={!!message(path)}>
      <FieldLabel htmlFor={id(path)}>{label}</FieldLabel>
      {input}
      {hint ? <FieldDescription>{hint}</FieldDescription> : null}
      <FieldError errors={message(path)} />
    </Field>
  );

  const text = (path: Path, label: ReactNode, maxLength: number, options: { ltr?: boolean; placeholder?: string; hint?: string } = {}) =>
    field(
      path,
      label,
      <Input
        id={id(path)}
        dir={options.ltr ? "ltr" : undefined}
        autoComplete="off"
        maxLength={maxLength}
        placeholder={options.placeholder}
        className={formInputClass}
        aria-invalid={!!message(path)}
        {...register(path)}
      />,
      options.hint,
    );

  const toggle = (path: "is_active" | "badge_visible" | "pause_on_hover" | "closable") => (
    <Controller
      control={control}
      name={path}
      render={({ field: input }) => (
        <SwitchRow label={t(path)} hint={t(`hint.${path}`)} on={t("on")} off={t("off")} checked={input.value} onChange={input.onChange} />
      )}
    />
  );

  const colour = (path: "background_color" | "text_color") => (
    <Controller
      control={control}
      name={path}
      render={({ field: input }) =>
        field(
          path,
          t(path),
          <div className="flex gap-2">
            <input
              type="color"
              aria-label={t("pickColor", { name: t(path) })}
              value={isHexColor(input.value) ? input.value : "#000000"}
              onChange={(event) => input.onChange(event.target.value.toUpperCase())}
              className="h-11 w-14 shrink-0 cursor-pointer rounded-lg border border-input bg-card p-1 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            />
            <Input
              id={id(path)}
              dir="ltr"
              autoComplete="off"
              spellCheck={false}
              maxLength={7}
              className={cn(formInputClass, "font-mono")}
              aria-invalid={!!message(path)}
              value={input.value}
              onChange={input.onChange}
              onBlur={input.onBlur}
              ref={input.ref}
            />
          </div>,
        )
      }
    />
  );

  const slider = (path: "speed" | "gap", step: number) => (
    <Controller
      control={control}
      name={path}
      render={({ field: input }) =>
        field(
          path,
          <span className="flex w-full items-center justify-between gap-2">
            {t(path)}
            <bdi className="text-sm font-normal text-soft-foreground tabular-nums">{t(`unit.${path}`, { value: input.value })}</bdi>
          </span>,
          <input
            id={id(path)}
            type="range"
            min={limits[path].min}
            max={limits[path].max}
            step={step}
            value={input.value}
            onChange={(event) => input.onChange(event.target.valueAsNumber)}
            onBlur={input.onBlur}
            ref={input.ref}
            className="h-11 w-full cursor-pointer accent-sec-btn focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          />,
        )
      }
    />
  );

  const day = (path: "starts_at" | "ends_at") => (
    <Controller
      control={control}
      name={path}
      render={({ field: input }) =>
        field(
          path,
          t(path),
          <DateField id={id(path)} value={input.value} onChange={input.onChange} invalid={!!message(path)} placeholder={t(`placeholder.${path}`)} />,
          t(`hint.${path}`),
        )
      }
    />
  );

  const contrast = isHexColor(values.background_color) && isHexColor(values.text_color) ? contrastRatio(values.background_color, values.text_color) : null;

  function add() {
    const next = Math.max(0, ...form.getValues("messages").map((item) => item.id)) + 1;
    messages.append({ id: next, text_ar: "", text_en: "", link: "" }, { focusName: `messages.${messages.fields.length}.text_ar` });
  }

  function reorder(order: number[]) {
    const now = form.getValues("messages");
    messages.replace(order.flatMap((key) => now.find((item) => item.id === key) ?? []));
  }

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <AnnouncementPreview values={values} />

      <FormGroup icon={Power} title={t("group.state")}>
        {toggle("is_active")}
        {values.is_active && values.messages.length === 0 ? <Warning>{t("warning.empty")}</Warning> : null}
      </FormGroup>

      <FormGroup icon={MessagesSquare} title={t("group.messages")} hint={t("messagesHint")}>
        {messages.fields.length === 0 ? (
          <p className="rounded-lg border border-dashed border-line px-3 py-4 text-center text-sm text-soft-foreground">{t("noMessages")}</p>
        ) : (
          <SortableList
            items={messages.fields.map((item, index) => ({ id: item.id, name_ar: t("message", { number: index + 1 }), index }))}
            onReorder={reorder}
            className="grid gap-3"
            itemClassName="flex rounded-lg border border-line bg-card"
            renderItem={(item, handle) => (
              <>
                {handle}
                <div className="grid min-w-0 flex-1 gap-3 py-3 pe-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold">{item.name_ar}</p>
                    <button
                      type="button"
                      onClick={() => messages.remove(item.index)}
                      aria-label={t("remove", { name: item.name_ar })}
                      className="flex size-9 items-center justify-center rounded-lg text-destructive hover:bg-danger-soft focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                    >
                      <Trash2 className="size-4.5" aria-hidden />
                    </button>
                  </div>
                  {text(`messages.${item.index}.text_ar`, <>{t("text_ar")}<Required /></>, limits.text, { placeholder: t("placeholder.text_ar") })}
                  {text(`messages.${item.index}.text_en`, t("text_en"), limits.text, { ltr: true, hint: t("hint.text_en") })}
                  {text(`messages.${item.index}.link`, t("link"), limits.link, { ltr: true, placeholder: "/c/mobiles", hint: t("hint.link") })}
                </div>
              </>
            )}
          />
        )}
        <Button type="button" variant="outline" className="h-11 gap-1.5 rounded-lg" disabled={messages.fields.length >= limits.messages} onClick={add}>
          <Plus className="size-4.5" aria-hidden />
          {messages.fields.length >= limits.messages ? t("full", { max: limits.messages }) : t("add")}
        </Button>
      </FormGroup>

      <FormGroup icon={Tag} title={t("group.badge")}>
        {toggle("badge_visible")}
        {values.badge_visible ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {text("badge_ar", <>{t("badge_ar")}<Required /></>, limits.badge)}
            {text("badge_en", t("badge_en"), limits.badge, { ltr: true, hint: t("hint.badge_en") })}
          </div>
        ) : null}
      </FormGroup>

      <FormGroup icon={Palette} title={t("group.colors")}>
        <div className="grid gap-4 sm:grid-cols-2">
          {colour("background_color")}
          {colour("text_color")}
        </div>
        {contrast !== null && contrast < 4.5 ? <Warning>{t("warning.contrast")}</Warning> : null}
      </FormGroup>

      <FormGroup icon={MoveHorizontal} title={t("group.motion")}>
        <div className="grid gap-4 sm:grid-cols-2">
          {slider("speed", 1)}
          {slider("gap", 5)}
        </div>
        <Controller
          control={control}
          name="direction"
          render={({ field: input }) => (
            <Field>
              <FieldLabel>{t("direction")}</FieldLabel>
              <div role="radiogroup" aria-label={t("direction")} className="flex flex-wrap gap-1.5">
                {directions.map((direction) => {
                  const chosen = direction === input.value;
                  return (
                    <button
                      key={direction}
                      type="button"
                      role="radio"
                      aria-checked={chosen}
                      onClick={() => input.onChange(direction)}
                      className={cn(
                        "h-10 rounded-lg px-3.5 text-sm font-medium ring-1 transition-colors duration-200 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                        chosen ? "bg-sec-btn text-white ring-sec-btn" : "bg-card text-foreground ring-input hover:bg-muted",
                      )}
                    >
                      {t(`directions.${direction}`)}
                    </button>
                  );
                })}
              </div>
              <FieldDescription>{t("hint.direction")}</FieldDescription>
            </Field>
          )}
        />
        {toggle("pause_on_hover")}
        {toggle("closable")}
      </FormGroup>

      <FormGroup icon={CalendarClock} title={t("group.schedule")} hint={t("scheduleHint")}>
        <div className="grid gap-4 sm:grid-cols-2">
          {day("starts_at")}
          {day("ends_at")}
        </div>
      </FormGroup>

      <SaveBar
        pinned
        dirty={dirty}
        busy={busy}
        status={status}
        submitLabel={busy ? t("saving") : t("save")}
        onUndo={() => {
          form.reset();
          setStatus(undefined);
        }}
      />
    </form>
  );
}

function Warning({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="flex items-start gap-2 rounded-lg bg-warning-soft px-3 py-2 text-sm/6 font-medium text-warning">
      <TriangleAlert className="mt-1 size-4 shrink-0" aria-hidden />
      {children}
    </p>
  );
}
