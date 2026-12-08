import type { Metadata } from "next";
import { LoginForm } from "@/features/admin/auth/components/LoginForm";
import { adminT } from "@/features/admin/i18n";
import { Wordmark } from "@/features/admin/shell/Wordmark";

const t = adminT("Login");

export const metadata: Metadata = { title: t("title") };

/**
 * Admin login. Phone first (the owner signs in from the phone, SRS §6): one column, full width.
 * From `lg` up, a brand panel sits on the end side (left in RTL).
 */
export default function AdminLoginPage() {
  return (
    <main className="grid min-h-dvh bg-background lg:grid-cols-2">
      <section className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-sm">
          <Wordmark className="mb-12 text-3xl lg:hidden" />

          <header className="mb-8">
            <h1 className="text-2xl/8 font-semibold text-balance">{t("heading")}</h1>
            <p className="mt-2 text-base/7 text-muted-foreground text-pretty">{t("subheading")}</p>
          </header>

          <LoginForm />
        </div>
      </section>

      <aside className="hidden flex-col justify-between bg-primary p-12 text-primary-foreground lg:flex">
        <Wordmark inverted className="text-4xl" />
        <div className="max-w-md">
          <p className="text-3xl/[2.75rem] font-semibold text-balance">{t("panelTitle")}</p>
          <p className="mt-4 text-lg/8 text-primary-foreground/85 text-pretty">{t("panelText")}</p>
        </div>
      </aside>
    </main>
  );
}
