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
    <div data-page="themed" className="animate-page-in mx-auto max-w-120 space-y-5">
      <SectionHeader
        icon={KeyRound}
        title={t("changeTitle")}
        description={
          <>
            {t("changeText")}
            <span className="mt-0.5 block text-xs">
              {t.rich("account", { email: () => <bdi dir="ltr">{user.email}</bdi> })}
            </span>
          </>
        }
      />
      <ChangePasswordForm />
    </div>
  );
}
