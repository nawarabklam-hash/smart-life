import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { ChangePasswordScreen } from "@/features/admin/auth/screens/ChangePasswordScreen";

export const metadata: Metadata = { title: adminT("Password")("changeTitle") };

/** /admin/password: change one's own password, for the owner and staff (contract PUT /admin/me/password). */
export default function AdminPasswordPage() {
  return <ChangePasswordScreen />;
}
