"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/admin/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/admin/ui/field";
import { Textarea } from "@/components/admin/ui/textarea";
import { ApiError } from "@/lib/api/errors";
import { useAddOrderNote } from "../hooks";
import { noteSchema, type NoteInput } from "../schemas";

/**
 * Writes a staff-only note on the order (SRS §6.4). After it is saved the page is refreshed from
 * the server, so the new note shows with its author and time as the server stored them.
 */
export function AddNoteForm({ orderId }: { orderId: number }) {
  const t = useTranslations("Order.notes");
  const tForm = useTranslations("Order.form");
  const tActions = useTranslations("Order.actions");
  const id = useId();
  const router = useRouter();
  const addNote = useAddOrderNote(orderId);
  const [serverMessage, setServerMessage] = useState<string | undefined>();
  const [refreshing, startRefresh] = useTransition();

  const form = useForm<NoteInput>({ resolver: zodResolver(noteSchema), defaultValues: { body: "" } });
  const error = form.formState.errors.body;
  const errorMessage = error?.message
    ? [{ message: error.type === "server" ? error.message : tForm(error.message as Parameters<typeof tForm>[0]) }]
    : undefined;
  const busy = addNote.isPending || refreshing;

  const submit = form.handleSubmit((values) => {
    setServerMessage(undefined);
    addNote.mutate(values, {
      onSuccess: () =>
        startRefresh(() => {
          form.reset();
          router.refresh();
        }),
      onError: (failure) => {
        const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
        const fieldMessage = apiError.fieldErrors.body?.[0];
        if (fieldMessage) form.setError("body", { type: "server", message: fieldMessage });
        else setServerMessage(apiError.message || tActions("error"));
        // A lost session or a missing order: reloading shows the login or not-found page.
        if (apiError.status === 401 || apiError.status === 404) startRefresh(() => router.refresh());
      },
    });
  });

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="mb-4 grid gap-2">
      <Field data-invalid={!!error}>
        <FieldLabel htmlFor={id} className="sr-only">
          {t("label")}
        </FieldLabel>
        <Textarea
          id={id}
          rows={2}
          maxLength={5000}
          placeholder={t("placeholder")}
          className="min-h-20 text-base md:text-base"
          aria-invalid={!!error}
          {...form.register("body")}
        />
        <FieldError errors={errorMessage} />
      </Field>
      {serverMessage ? (
        <p role="alert" className="text-sm text-destructive">
          {serverMessage}
        </p>
      ) : null}
      <Button type="submit" disabled={busy} className="h-10 justify-self-end rounded-lg px-4">
        {busy ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : null}
        {busy ? tActions("saving") : t("add")}
      </Button>
    </form>
  );
}
