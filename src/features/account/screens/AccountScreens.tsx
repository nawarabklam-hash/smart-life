import { ChevronRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Suspense, type ReactNode } from "react";
import { getAllGovernorates } from "@/features/locations/services";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { links } from "@/lib/links";
import { toSummary } from "../components/account-summary";
import { AccountDetails } from "../components/AccountDetails";
import { AccountNav, AccountSidebar } from "../components/AccountNav";
import { AuthFormSkeleton } from "../components/AuthCard";
import { EmailForm, PasswordForm, ProfileForm } from "../components/ProfileForms";
import { SectionCard } from "../components/SectionCard";
import { TraderApplicationForm } from "../components/TraderApplicationForm";
import { TraderStatusCard } from "../components/TraderStatusCard";
import { OTHER_DISTRICT } from "../schemas";
import { getMyTraderProfile, getStoreUser, requireStoreUser } from "../session";

/**
 * "My account" (TD §8.1 account/). Every page checks the session on the server (requireStoreUser)
 * inside <Suspense>, since it reads the cookie; a guest goes to sign-in and comes back.
 */

/** The side column (desktop), from the layout. The page itself sends a guest to sign-in (with its own path). */
export async function AccountSide({ locale }: { locale: AppLocale }) {
  const user = await getStoreUser(locale).catch(() => null);
  return user ? <AccountSidebar user={toSummary(user)} /> : null;
}

const backLink =
  "inline-flex min-h-11 items-center gap-1 self-start rounded-full pe-3 text-sm font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary";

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
      <Link href={links.home()} className={backLink}>
        <ChevronRight className="size-5 ltr:-scale-x-100" aria-hidden />
        {t("nav.previous")}
      </Link>
      <h1 className="sr-only">{t("meta.home")}</h1>
      <div className="rounded-2xl border border-border bg-surface p-2">
        <AccountDetails user={summary} />
      </div>
      <AccountNav user={summary} variant="list" />
    </div>
  );
}

/** A section page: a way back to the account list (phone and desktop, owner), then the title and the content. */
async function SectionPage({ title, children }: { title: string; children: ReactNode }) {
  const t = await getTranslations("Account.nav");
  return (
    <div className="flex flex-col gap-5">
      <Link href={links.account()} className={backLink}>
        <ChevronRight className="size-5 ltr:-scale-x-100" aria-hidden />
        {t("back")}
      </Link>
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
  const user = await requireStoreUser(locale, links.accountTrader());
  const [profile, governorates] = await Promise.all([getMyTraderProfile(locale), getAllGovernorates(locale)]);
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
