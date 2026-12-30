import { getTranslations } from "next-intl/server";
import { Suspense, type ReactNode } from "react";
import { getAllGovernorates } from "@/features/locations/services";
import type { AppLocale } from "@/i18n/routing";
import { links } from "@/lib/links";
import { toSummary } from "../components/account-summary";
import { AccountDetails } from "../components/AccountDetails";
import { AccountNav } from "../components/AccountNav";
import { BackLink, BackLinkTo } from "../components/BackLink";
import { AuthFormSkeleton } from "../components/AuthCard";
import { EmailForm, PasswordForm, ProfileForm } from "../components/ProfileForms";
import { ProductRequestForm } from "../components/ProductRequestForm";
import { SectionCard } from "../components/SectionCard";
import { TraderApplicationForm } from "../components/TraderApplicationForm";
import { TraderStatusCard } from "../components/TraderStatusCard";
import { OTHER_DISTRICT, PRODUCT_REQUEST_MAX } from "../schemas";
import { getMyTraderProfile, requireStoreUser, requireStoreUserWith } from "../session";

/**
 * "My account" (TD §8.1 account/). Every page checks the session on the server (requireStoreUser)
 * inside <Suspense>, since it reads the cookie; a guest goes to sign-in and comes back.
 */

/** /account: a way back home, who is signed in, then the sections as a list (phone and desktop). */
export function AccountHomeScreen({ locale }: { locale: AppLocale }) {
  return (
    <div className="mx-auto w-full max-w-2xl">
      <Suspense fallback={<AuthFormSkeleton fields={2} />}>
        <AccountHome locale={locale} />
      </Suspense>
    </div>
  );
}

async function AccountHome({ locale }: { locale: AppLocale }) {
  const [t, user] = await Promise.all([getTranslations("Account"), requireStoreUser(locale, links.account())]);
  const summary = toSummary(user);
  return (
    <div className="flex flex-col gap-4">
      {/* Owner: "Back" leaves the account for the store's home page. */}
      <BackLinkTo label={t("nav.previous")} />
      <h1 className="sr-only">{t("meta.home")}</h1>
      <div className="rounded-2xl border border-border bg-surface p-2">
        <AccountDetails user={summary} />
      </div>
      <AccountNav user={summary} />
    </div>
  );
}

/** A section page (owner): "Back" to where it was opened from, then the title and the content only. */
async function SectionPage({ title, children }: { title: string; children: ReactNode }) {
  const t = await getTranslations("Account.nav");
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      {/* Reading the URL waits inside <Suspense> (Cache Components): until then, back home. */}
      <Suspense fallback={<BackLinkTo label={t("previous")} />}>
        <BackLink label={t("previous")} />
      </Suspense>
      <h1 className="text-2xl font-bold text-fg">{title}</h1>
      {children}
    </div>
  );
}

/** /account/profile: details, email and password, three cards on one page (owner, 2026-12-17). */
export async function ProfileScreen({ locale }: { locale: AppLocale }) {
  const t = await getTranslations("Account.profile");
  return (
    <SectionPage title={t("title")}>
      <Suspense fallback={<AuthFormSkeleton fields={3} />}>
        <Profile locale={locale} />
      </Suspense>
    </SectionPage>
  );
}

async function Profile({ locale }: { locale: AppLocale }) {
  const [t, user] = await Promise.all([getTranslations("Account.profile"), requireStoreUser(locale, links.accountProfile())]);
  return (
    <div className="flex flex-col gap-5">
      <SectionCard title={t("details")} id="details">
        <ProfileForm initial={{ name: user.name, phone: user.phone ?? "", locale: user.locale }} />
      </SectionCard>
      <SectionCard title={t("email")} id="email">
        <EmailForm current={user.email} />
      </SectionCard>
      <SectionCard title={t("password")} id="password">
        <PasswordForm />
      </SectionCard>
    </div>
  );
}

/**
 * /account/trader: "Become a trader" for a customer who never applied, otherwise the status and the
 * details sent. A rejected trader may apply again from here (contract: customer without a profile,
 * or `rejected`). The emails about the decision link to this page.
 */
export async function TraderScreen({ locale }: { locale: AppLocale }) {
  const t = await getTranslations("Account.trader");
  return (
    <Suspense
      fallback={
        <SectionPage title={t("title")}>
          <AuthFormSkeleton fields={4} />
        </SectionPage>
      }
    >
      <Trader locale={locale} />
    </Suspense>
  );
}

async function Trader({ locale }: { locale: AppLocale }) {
  const t = await getTranslations("Account.trader");
  const { user, data } = await requireStoreUserWith(locale, links.accountTrader(), () =>
    Promise.all([getMyTraderProfile(locale), getAllGovernorates(locale)]),
  );
  const [profile, governorates] = await data;
  const options = governorates.map(({ id, name }) => ({ id, name }));

  if (!profile) {
    return (
      <SectionPage title={t("applyTitle")}>
        <p className="text-fg-muted">{t("applyIntro")}</p>
        <SectionCard title={t("shop")} id="shop">
          <TraderApplicationForm
            governorates={options}
            accountPhone={user.phone ?? null}
            initial={{ shop_name: "", governorate_id: "", district: "", district_other: "", address: "" }}
          />
        </SectionCard>
      </SectionPage>
    );
  }

  return (
    <SectionPage title={t("title")}>
      <TraderStatusCard profile={profile} locale={locale} />
      {profile.status === "rejected" ? (
        <SectionCard title={t("applyTitle")} id="reapply">
          <p className="mb-5 text-sm text-fg-muted">{t("reapplyIntro")}</p>
          <TraderApplicationForm
            governorates={options}
            accountPhone={user.phone ?? null}
            initial={{
              shop_name: profile.shop_name,
              governorate_id: String(profile.governorate.id),
              district: profile.district ? String(profile.district.id) : profile.district_other ? OTHER_DISTRICT : "",
              district_other: profile.district_other ?? "",
              address: profile.address,
            }}
          />
        </SectionCard>
      ) : null}
    </SectionPage>
  );
}

/** /account/product-request (owner, 2026-12-30): ask for a product the store does not have, `?q=` in words. */
export async function ProductRequestScreen({ locale, searchParams }: { locale: AppLocale; searchParams: Promise<{ q?: string | string[] }> }) {
  const t = await getTranslations("Account.productRequest");
  return (
    <SectionPage title={t("title")}>
      <p className="text-fg-muted">{t("intro")}</p>
      <Suspense fallback={<AuthFormSkeleton fields={2} />}>
        <ProductRequest locale={locale} searchParams={searchParams} />
      </Suspense>
    </SectionPage>
  );
}

async function ProductRequest({ locale, searchParams }: { locale: AppLocale; searchParams: Promise<{ q?: string | string[] }> }) {
  const { q } = await searchParams;
  const text = (Array.isArray(q) ? (q[0] ?? "") : (q ?? "")).trim().slice(0, PRODUCT_REQUEST_MAX);
  const user = await requireStoreUser(locale, links.accountProductRequest(text));
  return (
    <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
      <ProductRequestForm accountPhone={user.phone ?? null} initial={text} />
    </div>
  );
}
