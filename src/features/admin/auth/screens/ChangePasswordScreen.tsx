import { adminT } from "@/features/admin/i18n";
import { ChangePasswordForm } from "../components/ChangePasswordForm";
import { requireAdmin } from "../session";

/**
 * /admin/password: every admin (owner or staff) changes their own password from the account menu.
 * No ability needed, only a session (checked on the server, as in every panel page).
 */
export async function ChangePasswordScreen() {
  const t = adminT("Password");
  const user = await requireAdmin();

  return (
    <div className="mx-auto max-w-lg space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl/8 font-semibold">{t("changeTitle")}</h1>
        <p className="text-sm/6 text-soft-foreground">{t("changeText")}</p>
        <p className="text-sm text-soft-foreground">
          <bdi dir="ltr">{user.email}</bdi>
        </p>
      </header>
      <section className="rounded-xl p-4 ring-1 ring-foreground/10 sm:p-6">
        <ChangePasswordForm />
      </section>
    </div>
  );
}
