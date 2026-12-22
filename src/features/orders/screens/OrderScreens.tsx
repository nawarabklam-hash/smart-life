import { CircleCheck } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { ContinueShopping } from "@/components/layout/ContinueShopping";
import { PageTopBar } from "@/components/layout/PageTopBar";
import { buttonStyles } from "@/components/ui/button-styles";
import { CopyButton } from "@/components/ui/CopyButton";
import { getStoreToken, requireStoreUser } from "@/features/account/session";
import { getPublicSettings } from "@/features/settings/services";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { links } from "@/lib/links";
import { OrderDetail } from "../components/OrderDetail";
import { OrdersList, OrdersSkeleton } from "../components/OrdersList";
import { OrderTimeline } from "../components/OrderTimeline";
import { getMyOrder } from "../services";

/**
 * The orders pages (owner's orders spec, TD §8.1): the success page after "Place order", "My orders"
 * and one order. All signed-in only: the session is checked on the server inside <Suspense> (it reads
 * the cookie), and a guest goes to sign-in and comes back. Someone else's order is a 404 (server).
 */

type NumberParams = Promise<{ number: string }>;

/** Phones: the page's own top bar under the account layout's padding (globals.css, data-page="orders"). */
function TopBar({ title, backLabel, fallback }: { title: string; backLabel: string; fallback: string }) {
  return (
    <div className="-mx-4 -mt-6 mb-4 lg:hidden">
      <PageTopBar title={title} backLabel={backLabel} fallback={fallback} />
    </div>
  );
}

/** /account/orders */
export async function OrdersScreen({ locale }: { locale: AppLocale }) {
  const t = await getTranslations("Orders");
  return (
    <div data-page="orders">
      <TopBar title={t("list.title")} backLabel={t("back")} fallback={links.account()} />
      <ContinueShopping label={t("continueShopping")} className="mb-2" />
      <h1 className="mb-6 text-2xl font-bold max-lg:sr-only">{t("list.title")}</h1>
      <Suspense fallback={<OrdersSkeleton label={t("list.loading")} />}>
        <SignedIn locale={locale} path={links.accountOrders()}>
          <OrdersList />
        </SignedIn>
      </Suspense>
    </div>
  );
}

async function SignedIn({ locale, path, children }: { locale: AppLocale; path: string; children: React.ReactNode }) {
  await requireStoreUser(locale, path);
  return children;
}

/** /account/orders/{number} */
export async function OrderScreen({ locale, params }: { locale: AppLocale; params: NumberParams }) {
  const t = await getTranslations("Orders");
  return (
    <div data-page="orders">
      <Suspense
        fallback={
          <>
            <TopBar title={t("detail.title")} backLabel={t("back")} fallback={links.accountOrders()} />
            <OrderSkeleton label={t("detail.loading")} />
          </>
        }
      >
        <Order locale={locale} params={params} />
      </Suspense>
    </div>
  );
}

async function Order({ locale, params }: { locale: AppLocale; params: NumberParams }) {
  const { number } = await params;
  await requireStoreUser(locale, links.accountOrder(number));
  const t = await getTranslations("Orders");
  // requireStoreUser has just read /me with it: the cookie is there.
  const token = (await getStoreToken()) as string;
  const [order, settings] = await Promise.all([getMyOrder(locale, token, number), getPublicSettings(locale)]);
  return (
    <>
      <TopBar title={order.number} backLabel={t("back")} fallback={links.accountOrders()} />
      {/* Owner, 2026-12-22: after the order, back to shopping ("My orders" is in the header). */}
      <ContinueShopping label={t("continueShopping")} className="mb-2" />
      <OrderDetail initial={order} whatsapp={settings.store.whatsapp ?? null} />
    </>
  );
}

function OrderSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="flex flex-col gap-4">
      <div className="h-14 w-48 animate-pulse rounded-card bg-surface-muted motion-reduce:animate-none" />
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_22.5rem] lg:gap-x-8">
        <div className="h-64 animate-pulse rounded-2xl bg-surface-muted motion-reduce:animate-none" />
        <div className="h-48 animate-pulse rounded-2xl bg-surface-muted motion-reduce:animate-none" />
      </div>
    </div>
  );
}

/** /checkout/success/{number}: the order is in (owner's orders spec). */
export async function SuccessScreen({ locale, params }: { locale: AppLocale; params: NumberParams }) {
  const t = await getTranslations("Orders.success");
  return (
    <div className="mx-auto w-full max-w-lg px-4 py-8 lg:py-12">
      <Suspense fallback={<div role="status" aria-label={t("loading")} className="h-96 animate-pulse rounded-2xl bg-surface-muted motion-reduce:animate-none" />}>
        <Success locale={locale} params={params} />
      </Suspense>
    </div>
  );
}

async function Success({ locale, params }: { locale: AppLocale; params: NumberParams }) {
  const { number } = await params;
  await requireStoreUser(locale, links.checkoutSuccess(number));
  const t = await getTranslations("Orders.success");
  const token = (await getStoreToken()) as string;
  const order = await getMyOrder(locale, token, number);

  return (
    <div className="flex flex-col items-center text-center">
      <span className="grid size-20 place-items-center rounded-full bg-success-soft text-on-success-soft">
        <CircleCheck className="size-10" aria-hidden />
      </span>
      <h1 className="mt-5 text-2xl font-bold">{t("title")}</h1>
      <div className="mt-3 flex items-center gap-2 text-sm">
        <span>
          {t("number")}{" "}
          <bdi dir="ltr" className="font-bold">
            {order.number}
          </bdi>
        </span>
        <CopyButton text={order.number} label={t("copy")} copiedLabel={t("copied")} />
      </div>
      <p className="mt-4 text-sm/6 text-fg-muted">{order.payment_method === "shamcash" ? t("shamcash") : t("cod")}</p>

      <div className="mt-8 w-full rounded-2xl border border-border bg-surface p-5 text-start">
        <OrderTimeline order={order} />
      </div>

      <div className="mt-8 flex w-full flex-col gap-3 sm:flex-row">
        <Link href={links.accountOrder(order.number)} className={buttonStyles({ className: "flex-1" })}>
          {t("details")}
        </Link>
        <Link href={links.home()} className={buttonStyles({ variant: "secondary", className: "flex-1" })}>
          {t("continue")}
        </Link>
      </div>
    </div>
  );
}
