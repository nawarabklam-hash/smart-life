import type { Metadata } from "next";
import { Logo } from "@/components/ui/Logo";
import { AuthTexts } from "@/features/admin/auth/components/AuthTexts";
import { LoginForm } from "@/features/admin/auth/components/LoginForm";
import { LoginShowcase } from "@/features/admin/auth/components/LoginShowcase";
import { adminT } from "@/features/admin/i18n";
import { enterAnimation } from "@/lib/motion";

const t = adminT("Login");

export const metadata: Metadata = { title: t("title") };

/**
 * Admin login. Phone first (the owner signs in from the phone, SRS §6): one column, full width,
 * colour logo on top. From `lg` up, a brand panel sits on the end side (left in RTL) with the
 * white logo, cut-out products (LoginShowcase), the title, and a large faded "S" mark behind.
 */
export default function AdminLoginPage() {
  return (
    <main className="grid min-h-dvh bg-background lg:grid-cols-2">
      <section className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-sm">
          <Logo className={`mb-10 h-20 lg:hidden ${enterAnimation}`} />

          <header className="mb-8">
            <h1 className="text-2xl/8 font-semibold text-balance">{t("heading")}</h1>
            <p className="mt-2 text-base/7 text-muted-foreground text-pretty">{t("subheading")}</p>
          </header>

          <AuthTexts>
            <LoginForm />
          </AuthTexts>
        </div>
      </section>

      <aside className="relative hidden items-center justify-center overflow-hidden bg-brand p-12 text-brand-foreground lg:flex">
        {/* Decoration only: the "S" mark, oversized and faded, bleeding off the corner. */}
        <Logo
          variant="mono"
          withText={false}
          title=""
          className={`pointer-events-none absolute -bottom-24 -inset-s-24 h-112 opacity-10 ${enterAnimation}`}
        />

        <div className="relative flex w-full max-w-md flex-col items-center text-center">
          <Logo variant="mono" className={`h-24 ${enterAnimation}`} />
          <LoginShowcase className="mt-10" />
          <p className={`mt-10 text-3xl/10 font-bold text-balance delay-600 ${enterAnimation}`}>{t("panelTitle")}</p>
          <p className={`mt-3 text-2xl/9 text-balance delay-700 ${enterAnimation}`}>{t("panelText")}</p>
        </div>
      </aside>
    </main>
  );
}
