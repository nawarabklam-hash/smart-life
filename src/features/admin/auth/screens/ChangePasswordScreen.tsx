import { KeyRound } from "lucide-react";
import { SectionHeader } from "@/components/admin/SectionHeader";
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
    <div data-page="themed" className="animate-page-in mx-auto max-w-lg space-y-5">
      <SectionHeader
        icon={KeyRound}
        title={t("changeTitle")}
        description={
          <>
            {t("changeText")} <bdi dir="ltr">{user.email}</bdi>
          </>
        }
      />
      <section className="rounded-xl p-4 ring-1 ring-foreground/10 sm:p-6">
        <ChangePasswordForm />
      </section>
    </div>
  );
}
