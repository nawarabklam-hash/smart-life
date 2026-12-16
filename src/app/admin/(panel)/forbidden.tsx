import type { Metadata } from "next";
import { requireAdmin } from "@/features/admin/auth/session";
import { adminT } from "@/features/admin/i18n";
import { AdminErrorState } from "@/features/admin/shell/AdminErrorState";
import { shownAbilities } from "@/features/admin/staff/abilities";

export const metadata: Metadata = { title: adminT("AdminError")("forbidden.title") };

/**
 * Shown when a panel page calls forbidden() (requireAbility): a staff account opened an owner's page
 * from an old or direct link. What the account can open comes from the same list as the staff page.
 */
export default async function AdminForbidden() {
  const user = await requireAdmin();
  const t = adminT("Staff");
  const allowed = shownAbilities.filter((ability) => user.abilities.includes(ability)).map((ability) => t(`abilities.names.${ability}`));
  return <AdminErrorState variant="forbidden" allowed={allowed} />;
}
