"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ImageUp, LoaderCircle, ScanBarcode } from "lucide-react";
import { Button } from "@/components/admin/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/admin/ui/dialog";
import { cn } from "@/lib/utils";
import { useBarcodeCamera, useBarcodePhoto } from "@/hooks/use-barcode-scanner";
import type { CameraProblem } from "@/lib/barcode";
import { prepareScanSignal, signalScan } from "@/lib/scan-signal";

/**
 * The camera button next to a barcode field or the product search (SRS §6.5). It opens a dialog that
 * reads the box with the back camera, or from a photo of it when the camera can't be used. The number
 * goes back through `onDetected`; typing it stays possible in the field itself.
 */
export function BarcodeScanButton({
  label,
  onDetected,
  className,
}: {
  label: string;
  onDetected: (code: string) => void;
  className?: string;
}) {
  const t = useTranslations("Products.scan");
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className={cn("size-10 shrink-0 rounded-lg", className)}
        aria-label={label}
        title={label}
        onClick={() => {
          prepareScanSignal();
          setOpen(true);
        }}
      >
        <ScanBarcode className="size-5" aria-hidden />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="gap-4 sm:max-w-md" showCloseButton={false}>
          <DialogHeader>
            <DialogTitle className="text-lg/7 font-semibold">{t("title")}</DialogTitle>
            <DialogDescription className="sr-only">{t("aiming")}</DialogDescription>
          </DialogHeader>
          {open ? (
            <Scanner
              onDetected={(code) => {
                setOpen(false);
                onDetected(code);
              }}
              onClose={() => setOpen(false)}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

function Scanner({ onDetected, onClose }: { onDetected: (code: string) => void; onClose: () => void }) {
  const t = useTranslations("Products.scan");
  const doneRef = useRef(false);
  const [problemFound, setProblemFound] = useState<CameraProblem | null>(null);

  function finish(code: string) {
    if (doneRef.current) return;
    doneRef.current = true;
    signalScan();
    onDetected(code);
  }

  const { videoRef, ready } = useBarcodeCamera({ onDetected: finish, onProblem: setProblemFound });
  const { photo, readPhoto } = useBarcodePhoto(finish);
  const camera = problemFound ?? (ready ? "on" : "starting");

  const cameraOn = camera === "starting" || camera === "on";
  const message = photo !== "idle" ? (photo === "reading" ? "reading" : "photoFailed") : camera === "on" ? "aiming" : camera;
  const problem = message !== "starting" && message !== "aiming" && message !== "reading";

  return (
    <>
      <div className={cn("relative aspect-4/3 overflow-hidden rounded-lg bg-foreground", !cameraOn && "hidden")}>
        <video ref={videoRef} className="size-full object-cover" muted playsInline aria-hidden />
        <div className="pointer-events-none absolute inset-x-[12%] top-1/2 h-2/5 -translate-y-1/2 rounded-lg border-2 border-background shadow-[0_0_0_100vmax] shadow-foreground/40" />
        {camera === "starting" ? (
          <LoaderCircle className="absolute start-1/2 top-1/2 size-6 -translate-1/2 animate-spin text-background" aria-hidden />
        ) : null}
      </div>

      <p
        role={problem ? "alert" : "status"}
        className={cn(
          "text-sm/6",
          problem ? "rounded-lg bg-destructive/10 px-3 py-2.5 text-destructive" : "text-soft-foreground",
        )}
      >
        {t(message)}
      </p>

      <DialogFooter className="gap-2 sm:justify-between">
        <label
          className={cn(
            "inline-flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-medium ring-1 ring-foreground/15 hover:bg-muted has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
            photo === "reading" && "pointer-events-none opacity-60",
          )}
        >
          {photo === "reading" ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden />
          ) : (
            <ImageUp className="size-4" aria-hidden />
          )}
          {t("photo")}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(event) => {
              void readPhoto(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
        </label>
        <Button type="button" variant="ghost" className="h-11 rounded-lg px-3" onClick={onClose}>
          {t("close")}
        </Button>
      </DialogFooter>
    </>
  );
}
