import Link from "next/link";
import { FileQuestion } from "lucide-react";
import { buttonVariants } from "@/components/admin/ui/button";
import { adminT } from "@/features/admin/i18n";

/** The panel's 404 body: shown inside the sidebar shell, so the user can keep navigating. */
export function NotFoundView() {
  const t = adminT("NotFound");
  return (
    <div className="flex flex-col items-center py-16 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-sidebar-accent text-primary">
        <FileQuestion className="size-7" aria-hidden />
      </span>
      <h1 className="mt-5 text-xl/8 font-semibold">{t("title")}</h1>
      <p className="mt-1 text-muted-foreground">{t("body")}</p>
      <Link href="/admin" className={buttonVariants({ className: "mt-6 h-10 rounded-xl px-5" })}>
        {t("back")}
      </Link>
    </div>
  );
}
