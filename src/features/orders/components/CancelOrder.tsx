"use client";

import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { buttonStyles } from "@/components/ui/button-styles";
import { Dialog } from "@/components/ui/Dialog";

/** The form and its checks (react-hook-form, zod) load when the dialog opens: few orders are cancelled. */
const CancelForm = dynamic(() => import("./CancelForm"), {
  ssr: false,
  loading: () => <div className="h-64 animate-pulse rounded-xl bg-surface-muted motion-reduce:animate-none" />,
});

/** "Cancel the order": a red outlined button (only when the server allows it, `can_cancel`). */
export function CancelOrderButton({ number }: { number: string }) {
  const t = useTranslations("Orders.cancel");
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={buttonStyles({ variant: "secondary", className: "flex-1 border-[1.5px] border-danger bg-transparent text-danger hover:bg-danger-soft" })}
      >
        {t("button")}
      </button>
      <Dialog open={open} onOpenChange={setOpen} title={t("title")} description={t("text")}>
        {/* A fresh form each time it opens. */}
        {open ? <CancelForm number={number} onDone={() => setOpen(false)} /> : null}
      </Dialog>
    </>
  );
}
