import type { ReactNode } from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { FileImage, History, ShieldAlert, Store } from "lucide-react";
import { AccountOrders } from "@/components/admin/AccountOrders";
import { BackLink } from "@/components/admin/BackLink";
import { TraderStatusBadge } from "@/components/admin/TraderStatusBadge";
import { listCustomerOrders } from "@/features/admin/customers/services";
import { adminT } from "@/features/admin/i18n";
import { formatDateTime } from "@/lib/format";
import { CrImage } from "../components/CrImage";
import { TraderActions } from "../components/TraderActions";
import { traderId, tradersAccess } from "../load";
import { traderHref, tradersHref } from "../schemas";
import { getTrader } from "../services";

type SearchParams = Record<string, string | string[] | undefined>;

function Card({ title, icon: Icon, children }: { title: string; icon: LucideIcon; children: ReactNode }) {
  return (
    <section className="rounded-xl p-4 ring-1 ring-foreground/10 sm:p-5">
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
 * /admin/traders/{id} (SRS §6.8): the shop's details, the commercial register image full size, the
 * timeline of its statuses with their reasons, its orders, and the transitions its status allows
 * (§4.3) with the required reason. `id` is the user's id.
 */
export async function TraderScreen({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const t = adminT("Traders");
  const tStatus = adminT("TraderStatus");
  const { token, canCustomers, canOrders } = await tradersAccess();
  const id = await traderId(params);
  const pageParam = (await searchParams).page;
  const page = Math.max(1, Number.parseInt(Array.isArray(pageParam) ? (pageParam[0] ?? "1") : (pageParam ?? "1"), 10) || 1);

  const [trader, orders] = await Promise.all([getTrader(token, id), canOrders ? listCustomerOrders(token, id, page) : null]);
  const profile = trader.profile;
  // Newest first: what happened last is what the owner needs.
  // Fields are optional in the contract: an entry without a status says nothing, so it is skipped.
  const history = [...trader.history].reverse().flatMap((entry) => (entry.to_status ? [{ ...entry, to_status: entry.to_status }] : []));

  return (
    <div className="space-y-5">
      <header className="space-y-3">
        <BackLink list={tradersHref({ status: trader.status })} label={t("back")} />
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="min-w-0 text-2xl/8 font-semibold break-words">{trader.shop_name}</h1>
          <TraderStatusBadge status={trader.status} />
        </div>
        <TraderActions id={trader.id} shop={trader.shop_name} status={trader.status} />
      </header>

      {trader.phone_matches_blocked || trader.user_status === "blocked" ? (
        <div role="note" className="space-y-1 rounded-xl bg-danger-soft px-4 py-3 text-sm/6 font-medium text-danger">
          {trader.user_status === "blocked" ? (
            <p className="flex items-start gap-2">
              <ShieldAlert className="mt-0.5 size-4.5 shrink-0" aria-hidden />
              {t("accountBlocked")}
            </p>
          ) : null}
          {trader.phone_matches_blocked ? (
            <p className="flex items-start gap-2">
              <ShieldAlert className="mt-0.5 size-4.5 shrink-0" aria-hidden />
              {t("phoneBlocked")}
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start xl:grid-cols-[22rem_minmax(0,1fr)]">
        <div className="space-y-4">
          <Card title={t("shop.title")} icon={Store}>
            <dl className={rows}>
              <Row label={t("shop.name")}>{trader.shop_name}</Row>
              <Row label={t("shop.owner")}>
                {canCustomers ? (
                  <Link href={`/admin/customers/${trader.id}`} className="text-primary hover:underline">
                    {trader.name}
                  </Link>
                ) : (
                  trader.name
                )}
              </Row>
              <Row label={t("shop.email")}>
                <bdi dir="ltr">{trader.email}</bdi>
              </Row>
              <Row label={t("shop.phone")}>
                {trader.phone ? (
                  <bdi dir="ltr" className="tabular-nums">
                    {trader.phone}
                  </bdi>
                ) : (
                  "—"
                )}
              </Row>
              <Row label={t("shop.governorate")}>{profile.governorate.name}</Row>
              {profile.district || profile.district_other ? (
                <Row label={t("shop.district")}>{profile.district?.name ?? profile.district_other}</Row>
              ) : null}
              <Row label={t("shop.address")}>{profile.address}</Row>
              <Row label={t("shop.source")}>{t(`source.${trader.source}`)}</Row>
              {trader.submitted_at ? <Row label={t("shop.submitted")}>{formatDateTime(trader.submitted_at)}</Row> : null}
              {trader.decided_at ? <Row label={t("shop.decided")}>{formatDateTime(trader.decided_at)}</Row> : null}
            </dl>
          </Card>

          <Card title={t("cr.title")} icon={FileImage}>
            {trader.cr_image_url ? (
              <CrImage url={trader.cr_image_url} shop={trader.shop_name} />
            ) : (
              <p className="rounded-lg bg-muted px-3 py-4 text-center text-sm text-soft-foreground">{t("cr.none")}</p>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <Card title={t("history.title")} icon={History}>
            {history.length === 0 ? (
              <p className="rounded-lg bg-muted px-3 py-4 text-center text-sm text-soft-foreground">{t("history.empty")}</p>
            ) : (
              <ol className="space-y-3 border-s-2 border-border ps-4">
                {history.map((entry, index) => (
                  <li key={`${entry.created_at}-${index}`} className="relative">
                    <span className="absolute -start-[1.4rem] top-1.5 size-2.5 rounded-full bg-primary" aria-hidden />
                    <p className="font-medium">
                      {entry.from_status
                        ? t("history.moved", { from: tStatus(entry.from_status), to: tStatus(entry.to_status) })
                        : t("history.created", { to: tStatus(entry.to_status) })}
                    </p>
                    <p className="text-sm text-soft-foreground">
                      {t("history.by", { name: entry.actor?.name ?? t("history.system"), date: entry.created_at ? formatDateTime(entry.created_at) : "—" })}
                    </p>
                    {entry.reason ? (
                      <p className="mt-1 rounded-lg bg-muted px-3 py-2 text-sm whitespace-pre-line">{t("history.reason", { reason: entry.reason })}</p>
                    ) : null}
                  </li>
                ))}
              </ol>
            )}
          </Card>

          {orders ? (
            <AccountOrders
              orders={orders}
              title={t("orders.title")}
              empty={t("orders.empty")}
              pageHref={(next) => traderHref(trader.id, next)}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
