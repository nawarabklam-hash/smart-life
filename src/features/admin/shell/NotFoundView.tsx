import Link from "next/link";
import { FileQuestion } from "lucide-react";
import { StatusView } from "@/components/admin/StatusView";
import { buttonVariants } from "@/components/admin/ui/button";
import { adminT } from "@/features/admin/i18n";
import { BackButton } from "./BackButton";

/** The panel's 404 body: shown inside the sidebar shell, so the user can keep navigating. */
export function NotFoundView() {
  const t = adminT("NotFound");
  return (
    <StatusView
      icon={FileQuestion}
      title={t("title")}
      text={t("body")}
      actions={
        <>
          <Link href="/admin" className={buttonVariants({ className: "h-11 rounded-lg px-5" })}>
            {t("home")}
          </Link>
          <BackButton label={t("back")} />
        </>
      }
    />
  );
}
