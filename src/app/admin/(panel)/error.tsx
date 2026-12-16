"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { CloudOff } from "lucide-react";
import { StatusView } from "@/components/admin/StatusView";
import { Button, buttonVariants } from "@/components/admin/ui/button";

/**
 * Error screen for any panel page (CLAUDE.md, Errors: 5xx / network -> error screen with retry).
 * It renders inside the panel shell, so the sidebar and the bell keep working. A server error comes
 * with a reference code (digest) that matches the server log: shown small, to quote when reporting.
 */
export default function PanelError({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations("PageError");
  const digest = error instanceof Error && "digest" in error && typeof error.digest === "string" ? error.digest : undefined;
  return (
    <StatusView
      role="alert"
      icon={CloudOff}
      tone="danger"
      title={t("title")}
      text={t("body")}
      actions={
        <>
          <Button type="button" onClick={() => retry()} className="h-11 rounded-lg px-5">
            {t("retry")}
          </Button>
          <Link href="/admin" className={buttonVariants({ variant: "outline", className: "h-11 rounded-lg px-5" })}>
            {t("home")}
          </Link>
        </>
      }
      note={
        digest ? (
          <>
            {t("code")} <bdi dir="ltr" className="font-mono">{digest}</bdi>
          </>
        ) : undefined
      }
    />
  );
}
