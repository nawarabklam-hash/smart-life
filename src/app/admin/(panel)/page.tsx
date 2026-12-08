import type { Metadata } from "next";
import { requireAdmin } from "@/features/admin/auth/session";
import { adminT } from "@/features/admin/i18n";

const t = adminT("Dashboard");

export const metadata: Metadata = { title: t("title") };

/** Temporary admin home: proves the session works. The real dashboard (SRS §6.2) comes next. */
export default async function AdminHomePage() {
  const user = await requireAdmin();

  return (
    <div className="space-y-2">
      <h1 className="text-2xl font-bold">{t("title")}</h1>
      <p className="text-muted-foreground">{t("welcome", { name: user.name })}</p>
    </div>
  );
}
