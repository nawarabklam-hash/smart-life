import type { ReactNode } from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { MapPin, ShieldAlert, Store, UserRound } from "lucide-react";
import { AccountOrders } from "@/components/admin/AccountOrders";
import { BackLink } from "@/components/admin/BackLink";
import { FreshOnVisit } from "@/components/admin/FreshOnVisit";
import { SectionHeader } from "@/components/admin/SectionHeader";
import { TraderStatusBadge } from "@/components/admin/TraderStatusBadge";
import { adminT } from "@/features/admin/i18n";
import { formatCount, formatDate, formatDateTime, formatPrice } from "@/lib/format";
import { AccountStatusBadge, TypeBadge } from "../components/CustomerBadges";
import { CustomerActions } from "../components/CustomerActions";
import { customerId, customersAccess } from "../load";
import { customerHref } from "../schemas";
import { getCustomer, listCustomerOrders, listGovernorates } from "../services";

type SearchParams = Record<string, string | string[] | undefined>;

function Card({ title, icon: Icon, children }: { title: string; icon: LucideIcon; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-line bg-card p-4 sm:p-5">
      <h2 className="mb-3 flex items-center gap-2 text-base font-semibold">
        <Icon className="size-5 text-primary" aria-hidden />
        {title}
      </h2>
      {children}
    </section>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-soft-foreground">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </>
  );
}

const rows = "grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm";

/**
 * /admin/customers/{id} (SRS §6.7): the account's details, its trader account if any, its addresses
 * and its orders. The owner also gets block / unblock (§4.4), the email fix and "convert to trader"
 * (§4.3). Wide screens put the orders beside the details.
 */
export async function CustomerScreen({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const t = adminT("Customers");
  const id = await customerId(params);
  const pageParam = (await searchParams).page;
  const page = Math.max(1, Number.parseInt(Array.isArray(pageParam) ? (pageParam[0] ?? "1") : (pageParam ?? "1"), 10) || 1);

  const { token, data, canBlock, canConvert, canOrders } = await customersAccess((token) => getCustomer(token, id));
  const [customer, orders, governorates] = await Promise.all([
    data,
    canOrders ? listCustomerOrders(token, id, page) : null,
    canConvert ? listGovernorates(token) : [],
  ]);
  const trader = customer.trader;

  return (
    <div data-page="themed" className="animate-page-in space-y-5">
      <SectionHeader
        icon={UserRound}
        title={customer.name}
        back={<BackLink list="/admin/customers" label={t("back")} />}
        meta={
          <>
            <TypeBadge customer={customer} />
            <AccountStatusBadge status={customer.status} />
          </>
        }
        actions={
          <FreshOnVisit>
            {/* Only what the buttons need goes to the browser. */}
            <CustomerActions
              customer={{ id: customer.id, name: customer.name, email: customer.email, status: customer.status, type: customer.type }}
              canBlock={canBlock}
              canConvert={canConvert}
              governorates={governorates.map(({ id, name_ar }) => ({ id, name_ar }))}
            />
          </FreshOnVisit>
        }
      />

      {customer.status === "blocked" ? (
        <div role="note" className="flex items-start gap-2 rounded-xl bg-danger-soft px-4 py-3 text-sm/6 text-danger">
          <ShieldAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
          <div>
            <p className="font-semibold">{t("blocked.title")}</p>
            {customer.blocked_at ? (
              <p>{t("blocked.since", { date: formatDateTime(customer.blocked_at), name: customer.blocked_by?.name ?? "—" })}</p>
            ) : null}
            {/* Only an admin with customers.block receives the reason (contract). */}
            {customer.blocked_reason ? <p className="whitespace-pre-line">{t("blocked.reason", { reason: customer.blocked_reason })}</p> : null}
          </div>
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start xl:grid-cols-[22rem_minmax(0,1fr)]">
        <div className="space-y-4">
          <Card title={t("details.title")} icon={UserRound}>
            <dl className={rows}>
              <Row label={t("details.email")}>
                <bdi dir="ltr">{customer.email}</bdi>
              </Row>
              <Row label={t("details.phone")}>
                {customer.phone ? (
                  <bdi dir="ltr" className="tabular-nums">
                    {customer.phone}
                  </bdi>
                ) : (
                  "—"
                )}
              </Row>
              {customer.locale ? <Row label={t("details.locale")}>{t(`details.locales.${customer.locale}`)}</Row> : null}
              <Row label={t("details.created")}>{formatDate(customer.created_at)}</Row>
              <Row label={t("details.lastLogin")}>
                {customer.last_login_at ? formatDateTime(customer.last_login_at) : t("details.never")}
              </Row>
              <Row label={t("details.orders")}>
                <span className="tabular-nums">{formatCount(customer.orders_count)}</span>
              </Row>
              <Row label={t("details.total")}>
                <span dir="ltr" className="font-latin font-semibold tabular-nums">
                  {formatPrice(customer.confirmed_total)}
                </span>
              </Row>
            </dl>
          </Card>

          {trader ? (
            <Card title={t("trader.title")} icon={Store}>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <TraderStatusBadge status={trader.status} />
                {canConvert ? (
                  <Link href={`/admin/traders/${customer.id}`} className="text-sm font-medium text-primary hover:underline">
                    {t("trader.open")}
                  </Link>
                ) : null}
              </div>
              <dl className={rows}>
                <Row label={t("trader.shop")}>{trader.shop_name}</Row>
                <Row label={t("trader.governorate")}>{trader.governorate.name}</Row>
                {trader.district || trader.district_other ? (
                  <Row label={t("trader.district")}>{trader.district?.name ?? trader.district_other}</Row>
                ) : null}
                <Row label={t("trader.address")}>{trader.address}</Row>
                {trader.last_reason ? (
                  <Row label={t("trader.lastReason")}>
                    <span className="whitespace-pre-line">{trader.last_reason}</span>
                  </Row>
                ) : null}
              </dl>
            </Card>
          ) : null}

          <Card title={t("addresses.title")} icon={MapPin}>
            {customer.addresses.length === 0 ? (
              <p className="rounded-lg bg-muted px-3 py-4 text-center text-sm text-soft-foreground">{t("addresses.empty")}</p>
            ) : (
              <ul className="divide-y text-sm">
                {customer.addresses.map((address) => (
                  <li key={address.id} className="py-3 first:pt-0 last:pb-0">
                    <p className="flex flex-wrap items-center gap-2 font-semibold">
                      {address.label}
                      {address.is_default ? (
                        <span className="rounded-full bg-info-soft px-2 py-0.5 text-xs text-info">{t("addresses.default")}</span>
                      ) : null}
                    </p>
                    <p className="mt-0.5 text-soft-foreground">
                      {[address.governorate.name, address.district?.name ?? address.district_other].filter(Boolean).join("، ")}
                    </p>
                    <p className="mt-0.5">{address.address_line}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        {orders ? (
          <AccountOrders
            orders={orders}
            title={t("orders.title")}
            empty={t("orders.empty")}
            pageHref={(page) => customerHref(customer.id, page)}
          />
        ) : null}
      </div>
    </div>
  );
}
