import type { Metadata } from "next";
import { AuthShell } from "@/features/admin/auth/components/AuthShell";
import { ForgotPasswordForm } from "@/features/admin/auth/components/ForgotPasswordForm";
import { adminT } from "@/features/admin/i18n";

const t = adminT("Password");

export const metadata: Metadata = { title: t("forgotTitle") };

/** /admin/forgot-password: asks for a reset link (public, like the login page). */
export default function AdminForgotPasswordPage() {
  return (
    <AuthShell title={t("forgotTitle")} text={t("forgotText")}>
      <ForgotPasswordForm />
    </AuthShell>
  );
}
