import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { getAllGovernorates } from "@/features/locations/services";
import { Link, redirect } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { links, safeNext } from "@/lib/links";
import { AuthCard, AuthClose, AuthFormSkeleton } from "../components/AuthCard";
import { ForgotPasswordForm } from "../components/ForgotPasswordForm";
import { LoginForm } from "../components/LoginForm";
import { RegisterForm } from "../components/RegisterForm";
import { ResetPasswordForm } from "../components/ResetPasswordForm";
import { isSignedIn } from "../session";

/**
 * The store's sign-in pages (TD §8.1 auth/: login, register, forgot, reset). The card and its title
 * render at once; the form waits inside <Suspense> for the URL (`next`, the reset link's token) and
 * the session check (Cache Components).
 */
type Search = Promise<Record<string, string | string[] | undefined>>;
type ScreenProps = { locale: AppLocale; searchParams: Search };

const linkClass = "font-semibold text-primary hover:underline";

/** Someone already signed in has nothing to do on these pages: back where they were going. */
async function leaveIfSignedIn(locale: AppLocale, target: string) {
  if (await isSignedIn(locale)) redirect({ href: target, locale });
}

function first(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}

export async function LoginScreen({ locale, searchParams }: ScreenProps) {
  const t = await getTranslations("Auth");
  return (
    <AuthCard title={t("login.title")} subtitle={t("login.subtitle")}>
      <Suspense fallback={<AuthFormSkeleton />}>
        <LoginBody locale={locale} searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function LoginBody({ locale, searchParams }: ScreenProps) {
  const [t, search] = await Promise.all([getTranslations("Auth"), searchParams]);
  const target = safeNext(first(search.next));
  await leaveIfSignedIn(locale, target);
  return (
    <>
      <AuthClose href={target} />
      <LoginForm next={target} />
      <p className="mt-6 text-center text-sm text-fg-muted">
        {t("login.noAccount")}{" "}
        <Link href={links.register(target)} className={linkClass}>
          {t("login.register")}
        </Link>
      </p>
    </>
  );
}

export async function RegisterScreen({ locale, searchParams }: ScreenProps) {
  const t = await getTranslations("Auth");
  return (
    <AuthCard title={t("register.title")}>
      <Suspense fallback={<AuthFormSkeleton fields={4} />}>
        <RegisterBody locale={locale} searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function RegisterBody({ locale, searchParams }: ScreenProps) {
  const [t, search, governorates] = await Promise.all([getTranslations("Auth"), searchParams, getAllGovernorates(locale)]);
  const target = safeNext(first(search.next));
  await leaveIfSignedIn(locale, target);
  return (
    <>
      <AuthClose href={target} />
      <RegisterForm governorates={governorates.map(({ id, name }) => ({ id, name }))} next={target} />
      <p className="mt-6 text-center text-sm text-fg-muted">
        {t("register.haveAccount")}{" "}
        <Link href={links.login(target)} className={linkClass}>
          {t("register.login")}
        </Link>
      </p>
    </>
  );
}

export async function ForgotPasswordScreen({ searchParams }: { searchParams: Search }) {
  const t = await getTranslations("Auth");
  return (
    <AuthCard title={t("forgot.title")} subtitle={t("forgot.subtitle")}>
      <Suspense fallback={<AuthFormSkeleton fields={1} />}>
        <ForgotBody searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function ForgotBody({ searchParams }: { searchParams: Search }) {
  const [t, search] = await Promise.all([getTranslations("Auth"), searchParams]);
  const login = links.login(safeNext(first(search.next)));
  return (
    <>
      <AuthClose href={login} />
      <ForgotPasswordForm />
      <p className="mt-6 text-center text-sm">
        <Link href={login} replace className={linkClass}>
          {t("forgot.back")}
        </Link>
      </p>
    </>
  );
}

export async function ResetPasswordScreen({ searchParams }: { searchParams: Search }) {
  const t = await getTranslations("Auth");
  return (
    <AuthCard title={t("reset.title")}>
      {/* Opened from an email: there is no page to go back to, so the X goes home. */}
      <AuthClose href={links.home()} />
      <Suspense fallback={<AuthFormSkeleton />}>
        <ResetBody searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

/** The emailed link is /{locale}/auth/reset?token=…&email=… (contract, store links). */
async function ResetBody({ searchParams }: { searchParams: Search }) {
  const [t, search] = await Promise.all([getTranslations("Auth"), searchParams]);
  const token = first(search.token);
  const email = first(search.email);
  if (!token || !email) {
    return (
      <p className="text-fg-muted">
        {t("reset.invalidLink")}{" "}
        <Link href={links.forgotPassword()} className={linkClass}>
          {t("reset.requestNew")}
        </Link>
      </p>
    );
  }
  return <ResetPasswordForm token={token} email={email} />;
}
