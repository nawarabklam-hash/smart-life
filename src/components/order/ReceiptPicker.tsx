"use client";

import { ImageUp } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState, type ChangeEvent } from "react";
import { FullscreenDialog } from "@/components/ui/FullscreenDialog";
import { RECEIPT_TYPES, type Receipt } from "@/hooks/use-receipt";

/**
 * The receipt upload area (owner's checkout spec), shared by the checkout and by "upload a new
 * receipt" on an order: a dashed area; once a photo is picked, its thumbnail (56px) with "Change"
 * and "Remove". A press on the thumbnail shows the photo full screen. `message` replaces the hint
 * (a server error); a wrong type or size picked here is said by the picker itself. `texts`: its words,
 * for a receipt or for the photo of a product a customer asks for.
 */
export function ReceiptPicker({
  id,
  receipt,
  message,
  texts = "Receipt",
}: {
  id: string;
  receipt: Receipt;
  message?: string;
  texts?: "Receipt" | "ProductPhoto";
}) {
  const t = useTranslations(texts);
  const input = useRef<HTMLInputElement>(null);
  const [viewing, setViewing] = useState(false);
  const messageId = `${id}-message`;
  const shown = receipt.problem === "type" ? t("wrongType") : receipt.problem === "size" ? t("tooBig") : message;

  const onChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0];
    event.target.value = "";
    if (picked) await receipt.pick(picked);
  };

  return (
    <div className="flex flex-col gap-1.5">
      <input
        ref={input}
        id={id}
        type="file"
        accept={RECEIPT_TYPES.join(",")}
        onChange={onChange}
        aria-invalid={shown ? true : undefined}
        aria-describedby={messageId}
        className="peer sr-only"
      />
      {receipt.preview ? (
        <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-2.5">
          <button
            type="button"
            onClick={() => setViewing(true)}
            aria-label={t("open")}
            className="size-14 shrink-0 overflow-hidden rounded-lg border border-control-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {/* A local object URL of the customer's own photo: next/image cannot load it. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={receipt.preview} alt="" className="size-full object-cover" />
          </button>
          <FullscreenDialog open={viewing} onOpenChange={setViewing} title={t("preview")} closeLabel={t("close")}>
            <div className="grid min-h-0 flex-1 place-items-center p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={receipt.preview} alt={t("preview")} className="max-h-full max-w-full object-contain" />
            </div>
          </FullscreenDialog>
          <span className="min-w-0 flex-1 text-sm font-semibold">{t("title")}</span>
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="min-h-10 rounded-full px-3 text-[13px] font-bold text-primary hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-primary"
          >
            {t("change")}
          </button>
          <button
            type="button"
            onClick={receipt.clear}
            className="min-h-10 rounded-full px-3 text-[13px] font-bold text-danger hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-primary"
          >
            {t("remove")}
          </button>
        </div>
      ) : (
        <label
          htmlFor={id}
          className="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border-2 border-dashed border-fg-subtle bg-surface px-4 py-6 text-center hover:border-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary"
        >
          <ImageUp className="size-7 text-primary" aria-hidden />
          <span className="text-sm font-bold">{t("upload")}</span>
        </label>
      )}
      <p id={messageId} role={shown ? "alert" : undefined} className={shown ? "text-sm text-danger" : "text-sm text-fg-muted"}>
        {shown ?? t("hint")}
      </p>
    </div>
  );
}
