import { Clock } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageTopBar } from "@/components/layout/PageTopBar";
import { BackLink } from "@/components/ui/BackLink";
import { buttonStyles } from "@/components/ui/button-styles";
import { getStoreToken, requireStoreUser } from "@/features/account/session";
import { getDeliveryGovernorates } from "@/features/locations/services";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { links } from "@/lib/links";
import { CheckoutForm } from "../components/CheckoutForm";
import { getMyAddresses, getPaymentInfo } from "../services";

/**
 * /checkout (TD §8.1, owner's checkout spec). Signed-in only: the session is checked on the server
 * inside <Suspense> (it reads the cookie), and a guest goes to sign-in and comes back here.
 * A trader whose first application is still under review cannot order (contract can_checkout):
 * they see why instead of the form. Phones: the page's own top bar (globals.css, data-page).
 */
export async function CheckoutScreen({ locale }: { locale: AppLocale }) {
  const t = await getTranslations("Checkout");
  return (
    <div data-page="checkout" className="pb-32 lg:pb-16">
      <PageTopBar title={t("title")} backLabel={t("back")} fallback={links.cart()} />
      <div className="mx-auto w-full max-w-7xl px-4 pt-4 lg:px-6 lg:pt-0">
        <BackLink href={links.cart()} className="mt-8">
          {t("backToCart")}
        </BackLink>
        <h1 className="mb-6 text-2xl font-bold max-lg:sr-only lg:mt-2">{t("title")}</h1>
        <Suspense fallback={<CheckoutSkeleton label={t("loading")} />}>
          <Checkout locale={locale} />
        </Suspense>
      </div>
    </div>
  );
}

async function Checkout({ locale }: { locale: AppLocale }) {
  const user = await requireStoreUser(locale, links.checkout());
  if (!user.can_checkout) return <PendingTrader />;
  // requireStoreUser has just read /me with it: the cookie is there.
  const token = (await getStoreToken()) as string;
  const [addresses, paymentInfo, governorates] = await Promise.all([
    getMyAddresses(locale, token),
    getPaymentInfo(locale, token),
    getDeliveryGovernorates(locale),
  ]);
  return (
    <CheckoutForm
      user={{ name: user.name, phone: user.phone ?? null }}
      addresses={addresses}
      governorates={governorates}
      paymentInfo={paymentInfo}
      canUseCoupon={user.pricing_tier !== "wholesale"}
    />
  );
}

/** A trader under review (owner's checkout spec): why they cannot order yet, and where to go. */
async function PendingTrader() {
  const t = await getTranslations("Checkout.pending");
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center py-12 text-center">
      <span className="grid size-20 place-items-center rounded-full bg-brand-soft text-primary-on-soft">
        <Clock className="size-9" aria-hidden />
      </span>
      <h2 className="mt-5 text-lg font-bold">{t("title")}</h2>
      <p className="mt-2 text-sm/6 text-fg-muted">{t("text")}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href={links.accountTrader(links.checkout())} className={buttonStyles()}>
          {t("status")}
        </Link>
        <Link href={links.cart()} className={buttonStyles({ variant: "secondary" })}>
          {t("cart")}
        </Link>
      </div>
    </div>
  );
}

/** While the session and the page's data load: the parts and the summary as shapes. */
function CheckoutSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="lg:grid lg:grid-cols-[minmax(0,1fr)_22.5rem] lg:gap-x-8">
      <div className="flex flex-col gap-4">
        {[0, 1, 2].map((index) => (
          <div key={index} className="h-44 animate-pulse rounded-2xl bg-surface-muted motion-reduce:animate-none" />
        ))}
      </div>
      <div className="mt-4 h-64 animate-pulse rounded-2xl bg-surface-card motion-reduce:animate-none max-lg:hidden lg:mt-0" />
    </div>
  );
}
