"use client";

import { useTranslations } from "next-intl";
import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/admin/ui/button";

/**
 * Error screen for any panel page (CLAUDE.md, Errors: 5xx / network -> error screen with retry).
 * It renders inside the panel shell, so the sidebar and the bell keep working.
 */
export default function PanelError({ retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations("PageError");
  return (
    <div role="alert" className="flex flex-col items-center py-16 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-danger-soft text-danger">
        <TriangleAlert className="size-7" aria-hidden />
      </span>
      <h1 className="mt-5 text-xl/8 font-semibold">{t("title")}</h1>
      <p className="mt-1 text-muted-foreground">{t("body")}</p>
      <Button onClick={() => retry()} className="mt-6 h-10 rounded-xl px-5">
        {t("retry")}
      </Button>
    </div>
  );
}
