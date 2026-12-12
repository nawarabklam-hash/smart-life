import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthShell } from "@/features/admin/auth/components/AuthShell";
import { ResetPasswordForm } from "@/features/admin/auth/components/ResetPasswordForm";
import { adminT } from "@/features/admin/i18n";

const t = adminT("Password");

export const metadata: Metadata = { title: t("resetTitle") };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

async function LinkForm({ searchParams }: { searchParams: PageProps<"/admin/reset-password">["searchParams"] }) {
  const params = await searchParams;
  return <ResetPasswordForm token={first(params.token)} email={first(params.email)} />;
}

/**
 * /admin/reset-password?token=&email=: the page the emailed links open, a reset link or a staff
 * invite (public, like the login page). The link's values are read per request, inside Suspense.
 */
export default function AdminResetPasswordPage({ searchParams }: PageProps<"/admin/reset-password">) {
  return (
    <AuthShell title={t("resetTitle")} text={t("resetText")}>
      <Suspense>
        <LinkForm searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}
