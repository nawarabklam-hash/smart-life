"use client";

import { Camera, ImageUp, LoaderCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { BrandIcon } from "@/components/ui/BrandIcon";
import { buttonStyles } from "@/components/ui/button-styles";
import { TextField } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { useBarcodeCamera, useBarcodePhoto } from "@/hooks/use-barcode-scanner";
import { usePathname, useRouter } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { isApiError } from "@/lib/api/errors";
import { isBarcode, normalizeBarcode, type CameraProblem } from "@/lib/barcode";
import { links } from "@/lib/links";
import { prepareScanSignal, signalScan } from "@/lib/scan-signal";
import { cn } from "@/lib/utils";
import { useBarcodeLookup } from "../hooks";

/** `start`: the number and the two other ways in, with what went wrong before, if anything. */
type View = { name: "start"; problem?: string } | { name: "camera" } | { name: "looking" } | { name: "missing"; code: string };

/**
 * The barcode window (SRS §2.7, screen 18): type the number, or scan with the camera, or photograph
 * the box. A match opens the product on that very combination, even unavailable. No match: ask on
 * WhatsApp (the message carries the number) or search by name. A refused camera leaves the other two.
 */
export default function BarcodePanel({
  locale,
  whatsapp,
  onClose,
  onSearchByName,
}: {
  locale: AppLocale;
  whatsapp: string | null;
  onClose: () => void;
  onSearchByName: () => void;
}) {
  const t = useTranslations("Barcode");
  const router = useRouter();
  const pathname = usePathname();
  const lookup = useBarcodeLookup(locale);
  const [view, setView] = useState<View>({ name: "start" });
  const [text, setText] = useState("");
  const [invalid, setInvalid] = useState(false);
  const { photo, readPhoto } = useBarcodePhoto(detected);

  function look(code: string) {
    if (lookup.isPending) return;
    setText(code);
    setView({ name: "looking" });
    lookup.mutate(code, {
      onSuccess: ({ product_slug, variant_id }) => {
        const href = links.product(product_slug, variant_id);
        onClose();
        if (decodeURIComponent(pathname) === `/p/${product_slug}`) {
          // Already on this product: its page keeps the combination picked there, so load it afresh.
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination
          window.location.assign(`/${locale}${href}`);
        } else router.push(href);
      },
      onError: (error) => {
        if (isApiError(error) && error.status === 404) setView({ name: "missing", code });
        else setView({ name: "start", problem: error.message || t("lookupFailed") });
      },
    });
  }

  function detected(code: string) {
    signalScan();
    look(code);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const code = normalizeBarcode(text);
    if (isBarcode(code)) look(code);
    else setInvalid(true);
  }

  if (view.name === "looking") {
    return (
      <div role="status" className="flex flex-col items-center gap-3 py-10 text-sm text-fg-muted">
        <LoaderCircle className="size-7 animate-spin text-primary motion-reduce:animate-none" aria-hidden />
        {t("looking")}
      </div>
    );
  }

  if (view.name === "missing") {
    return (
      <div className="flex flex-col gap-3">
        <div role="status" className="rounded-xl bg-surface-muted px-4 py-5 text-center">
          <p className="text-base font-bold">{t("missing")}</p>
          <p className="mt-1 text-sm text-fg-muted" dir="ltr">
            {view.code}
          </p>
        </div>
        {whatsapp ? (
          <a
            href={`${whatsapp}?text=${encodeURIComponent(t("whatsappMessage", { code: view.code }))}`}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonStyles()}
          >
            <BrandIcon name="whatsapp" />
            {t("askWhatsapp")}
          </a>
        ) : null}
        <button type="button" onClick={onSearchByName} className={buttonStyles({ variant: "secondary" })}>
          {t("searchByName")}
        </button>
        <div className="flex justify-between gap-2">
          <button type="button" onClick={() => setView({ name: "start" })} className={buttonStyles({ variant: "ghost" })}>
            {t("again")}
          </button>
          <button type="button" onClick={onClose} className={buttonStyles({ variant: "ghost" })}>
            {t("close")}
          </button>
        </div>
      </div>
    );
  }

  const photoButton = (
    <label
      className={buttonStyles({
        variant: "secondary",
        className: cn("cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary", photo === "reading" && "pointer-events-none opacity-60"),
      })}
    >
      {photo === "reading" ? <LoaderCircle className="size-5 animate-spin motion-reduce:animate-none" aria-hidden /> : <ImageUp className="size-5" aria-hidden />}
      {photo === "reading" ? t("reading") : t("photo")}
      <input
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={(event) => {
          void readPhoto(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
    </label>
  );
  const photoProblem = photo === "failed" ? <Problem text={t("photoFailed")} /> : null;

  if (view.name === "camera") {
    return (
      <div className="flex flex-col gap-3">
        <CameraView onDetected={detected} onProblem={(problem) => setView({ name: "start", problem: t(problem) })} />
        {photoProblem}
        {photoButton}
        <div className="flex justify-between gap-2">
          <button type="button" onClick={() => setView({ name: "start" })} className={buttonStyles({ variant: "ghost" })}>
            {t("manual")}
          </button>
          <button type="button" onClick={onClose} className={buttonStyles({ variant: "ghost" })}>
            {t("close")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {photoProblem ?? (view.problem ? <Problem text={view.problem} /> : null)}
      <button
        type="button"
        onClick={() => {
          prepareScanSignal();
          setView({ name: "camera" });
        }}
        className={buttonStyles()}
      >
        <Camera className="size-5" aria-hidden />
        {t("openCamera")}
      </button>
      {photoButton}
      <form onSubmit={onSubmit} noValidate className="mt-1 flex flex-col gap-3 border-t border-border pt-4">
        <TextField
          label={t("number")}
          hint={t("numberHint")}
          error={invalid ? t("numberInvalid") : undefined}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setInvalid(false);
          }}
          dir="ltr"
          inputMode="numeric"
          autoComplete="off"
          enterKeyHint="search"
          maxLength={20}
        />
        <div className="flex gap-2">
          <button type="submit" className={buttonStyles({ className: "flex-1" })}>
            {t("submit")}
          </button>
          <button type="button" onClick={onClose} className={buttonStyles({ variant: "ghost" })}>
            {t("close")}
          </button>
        </div>
      </form>
    </div>
  );
}

function Problem({ text }: { text: string }) {
  return (
    <div role="alert">
      <Notice tone="warning" size="md">
        {text}
      </Notice>
    </div>
  );
}

/** The camera picture with the frame to put the barcode in. */
function CameraView({ onDetected, onProblem }: { onDetected: (code: string) => void; onProblem: (problem: CameraProblem) => void }) {
  const t = useTranslations("Barcode");
  const { videoRef, ready } = useBarcodeCamera({ onDetected, onProblem });
  return (
    <>
      <div className="relative aspect-4/3 overflow-hidden rounded-xl bg-black">
        <video ref={videoRef} className="size-full object-cover" muted playsInline aria-hidden />
        <div className="pointer-events-none absolute inset-x-[12%] top-1/2 h-2/5 -translate-y-1/2 rounded-xl border-2 border-white shadow-[0_0_0_100vmax] shadow-black/40" />
        {ready ? null : <LoaderCircle className="absolute inset-0 m-auto size-7 animate-spin text-white motion-reduce:animate-none" aria-hidden />}
      </div>
      <p role="status" className="text-center text-sm text-fg-muted">
        {ready ? t("aiming") : t("starting")}
      </p>
    </>
  );
}
