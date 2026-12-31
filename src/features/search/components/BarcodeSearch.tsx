"use client";

import { ScanBarcode } from "lucide-react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { useRef, useState, type RefObject } from "react";
import { Dialog } from "@/components/ui/Dialog";
import type { AppLocale } from "@/i18n/routing";
import { prepareScanSignal } from "@/lib/scan-signal";
import { cn } from "@/lib/utils";

/** The camera, the lookup and the number field load when the window opens (TD, barcode search). */
const BarcodePanel = dynamic(() => import("./BarcodePanel"), {
  ssr: false,
  loading: () => <div className="h-64 animate-pulse rounded-xl bg-surface-muted motion-reduce:animate-none" />,
});

/**
 * The button beside the search box (SRS §2.7): find out if the box in your hand is sold here. Open to
 * everyone. "Search by name" closes the window and goes to `searchInput`.
 */
export function BarcodeSearch({
  locale,
  whatsapp,
  searchInput,
  className,
}: {
  locale: AppLocale;
  /** The store's WhatsApp chat link; without a number in the settings its button is not shown. */
  whatsapp: string | null;
  searchInput: RefObject<HTMLInputElement | null>;
  className?: string;
}) {
  const t = useTranslations("Barcode");
  const [open, setOpen] = useState(false);
  const byName = useRef(false);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          byName.current = false;
          prepareScanSignal();
          setOpen(true);
        }}
        aria-label={t("button")}
        title={t("button")}
        className={cn(
          "grid shrink-0 place-items-center rounded-full bg-brand-soft text-primary transition-colors hover:bg-brand-soft-hover focus-visible:outline-2 focus-visible:outline-primary dark:bg-surface-muted dark:text-fg",
          className,
        )}
      >
        <ScanBarcode className="size-5" aria-hidden />
      </button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title={t("title")}
        description={t("text")}
        finalFocus={() => (byName.current && searchInput.current) || true}
      >
        {/* A fresh window each time; closing it stops the camera. */}
        {open ? (
          <BarcodePanel
            locale={locale}
            whatsapp={whatsapp}
            onClose={() => setOpen(false)}
            onSearchByName={() => {
              byName.current = true;
              setOpen(false);
            }}
          />
        ) : null}
      </Dialog>
    </>
  );
}
