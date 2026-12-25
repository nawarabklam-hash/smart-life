import Link from "next/link";
import {
  History,
  Mail,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Printer,
  ReceiptText,
  ShieldAlert,
  StickyNote,
  Truck,
  UserRound,
} from "lucide-react";
import { BackLink } from "@/components/admin/BackLink";
import { FreshOnVisit } from "@/components/admin/FreshOnVisit";
import { InitialAvatar } from "@/components/admin/InitialAvatar";
import { SectionHeader } from "@/components/admin/SectionHeader";
import { buttonVariants } from "@/components/admin/ui/button";
import { adminT } from "@/features/admin/i18n";
import { formatCouponDiscount, formatDateTime, formatPrice, formatRate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AdminOrderDetail } from "../schemas";
import { AddNoteForm } from "./AddNoteForm";
import { Thumb } from "@/components/admin/Thumb";
import { OrderActions } from "./OrderActions";
import { OrderStatusCard } from "./OrderStatusCard";
import { OrderStatusBadge } from "@/components/admin/OrderStatusBadge";
import { Section } from "./OrderSection";
import { Syp } from "./Syp";

type Order = AdminOrderDetail;
type TimelineEntry = NonNullable<Order["admin_timeline"]>[number];

/** Order number, status, type, payment and date; plus the warnings that must be seen first. */
export function OrderHeader({ order }: { order: Order }) {
  const t = adminT("Order");
  const tOrders = adminT("Orders");

  return (
    <div className="space-y-3">
      <SectionHeader
        back={<BackLink list="/admin/orders" label={t("back")} />}
        icon={ReceiptText}
        title={
          <bdi dir="ltr" className="tabular-nums">
            {order.number}
          </bdi>
        }
        // A cancelled order shows its status in the status card under the header, not twice.
        meta={order.status === "CANCELLED" ? undefined : <OrderStatusBadge status={order.status} className="px-3 py-1 text-sm/[1.4]" />}
        description={
          <span className="flex flex-wrap gap-x-2">
            <span>{tOrders(`type.${order.type}`)}</span>
            <span aria-hidden>·</span>
            <span>{tOrders(`payment.${order.payment_method}`)}</span>
            <span aria-hidden>·</span>
            <span className="whitespace-nowrap">{t("submittedAt", { date: formatDateTime(order.submitted_at) })}</span>
          </span>
        }
        actions={
          // The A5 delivery slip opens in its own tab, so the order page stays where it was.
          <Link
            href={`/admin/orders/${order.id}/print`}
            target="_blank"
            className={cn(buttonVariants({ variant: "outline" }), "h-10 gap-1.5 rounded-lg bg-card px-4")}
          >
            <Printer className="size-4" aria-hidden />
            {adminT("Order.print")("button")}
          </Link>
        }
      />

      {order.status === "CANCELLED" ? (
        <OrderStatusCard
          status={order.status}
          isFraud={order.is_fraud}
          cancelledLine={cancelledLine(order)}
          fraudLine={order.is_fraud ? fraudLine(order) : undefined}
          reason={order.cancel_reason}
          userId={order.user_id}
          canBlock={order.available_actions.includes("block_customer")}
          canUnmark={order.available_actions.includes("unmark_fraud")}
          orderId={order.id}
        />
      ) : order.is_fraud ? (
        <Alert>{t("fraud")}</Alert>
      ) : null}
      {/* refund_due covers refund_notice (accepted receipt) and a receipt still pending at cancel (AUDIT1). */}
      {(order.refund_due ?? order.refund_notice) ? <Alert>{t("refundDue")}</Alert> : null}

      <FreshOnVisit>
        <OrderActions
          order={{
            id: order.id,
            number: order.number,
            status: order.status,
            available_actions: order.available_actions,
            advance_to: order.advance_to,
            revert_to: order.revert_to,
          }}
        />
      </FreshOnVisit>
    </div>
  );
}

/**
 * "ألغاه {name} · {date}": the name and time from the timeline's cancel entry (admin_timeline says who),
 * else who cancelled it (admin or customer) as the order says.
 */
function cancelledLine(order: Order): string {
  const t = adminT("Order");
  const entries: TimelineEntry[] = order.admin_timeline ?? order.timeline;
  const entry = entries.findLast((item) => item.to_status === "CANCELLED");
  const by = order.cancelled_by ? t(`cancelledBy.${order.cancelled_by}`) : t("cancelledBy.admin");
  if (!entry) return by;
  const date = formatDateTime(entry.at);
  return entry.actor?.name ? t("statusCard.cancelledBy", { name: entry.actor.name, date }) : t("statusCard.cancelledAt", { by, date });
}

/**
 * Why the fraud mark is there. The API sets is_fraud only when an admin cancels with the fraud option
 * (OrderStateMachine, `fraud=true` on POST /admin/orders/{id}/cancel): no automatic rule, no seed data.
 * So the reason is that choice, by whoever cancelled the order.
 */
function fraudLine(order: Order): string {
  const t = adminT("Order.statusCard");
  const entries: TimelineEntry[] = order.admin_timeline ?? order.timeline;
  const name = entries.findLast((item) => item.to_status === "CANCELLED")?.actor?.name;
  return name ? t("fraudWhy", { name }) : t("fraudWhyNoName");
}

function Alert({ children, tone = "danger" }: { children: React.ReactNode; tone?: "danger" | "muted" }) {
  return (
    <p
      role="alert"
      className={cn(
        "flex items-start gap-2 rounded-lg px-3 py-2.5 text-sm/6 font-medium",
        tone === "danger" ? "bg-danger-soft text-danger" : "border border-line bg-card text-soft-foreground",
      )}
    >
      <ShieldAlert className="mt-0.5 size-4.5 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

/** wa.me wants the number in international form with digits only (no "+", no spaces). */
function whatsappHref(phone: string) {
  return `https://wa.me/${phone.replace(/\D/g, "")}`;
}

/**
 * Name, phone with call and WhatsApp, email, a link to the customer's page and the blocked-phone
 * warning (SRS §6.4, §4.4). The link shows only for an admin who can open customers.
 */
export function CustomerSection({ order, profileHref }: { order: Order; profileHref?: string }) {
  const t = adminT("Order.customer");
  const action = cn(buttonVariants({ variant: "outline" }), "h-10 flex-1 gap-1.5 rounded-lg bg-card px-3 sm:flex-none");

  return (
    <Section title={t("title")} icon={UserRound}>
      {order.phone_matches_blocked ? (
        <p role="alert" className="mb-3 flex items-start gap-2 rounded-lg bg-danger-soft px-3 py-2.5 text-sm/6 font-medium text-danger">
          <ShieldAlert className="mt-0.5 size-4.5 shrink-0" aria-hidden />
          {t("blocked")}
        </p>
      ) : null}
      <div className="flex items-center gap-3">
        <InitialAvatar name={order.customer.name} className="size-10" />
        <div className="grid min-w-0 justify-items-start">
          <p className="max-w-full truncate text-[0.9375rem] font-semibold" title={order.customer.email ?? undefined}>
            {profileHref ? (
              <Link href={profileHref} className="text-primary underline-offset-4 hover:underline">
                {order.customer.name}
              </Link>
            ) : (
              order.customer.name
            )}
          </p>
          <bdi dir="ltr" className="text-[0.8125rem] text-soft-foreground tabular-nums">
            {order.customer.phone}
          </bdi>
        </div>
      </div>

      <p className="mt-3 text-xs text-soft-foreground">{t("snapshot")}</p>

      <div className="mt-3 flex flex-wrap gap-2">
        <a href={`tel:${order.customer.phone}`} className={action}>
          <Phone className="size-4" aria-hidden />
          {t("call")}
        </a>
        <a href={whatsappHref(order.customer.phone)} target="_blank" rel="noopener noreferrer" className={action}>
          <MessageCircle className="size-4" aria-hidden />
          {t("whatsapp")}
        </a>
        {order.customer.email ? (
          <a href={`mailto:${order.customer.email}`} className={action}>
            <Mail className="size-4" aria-hidden />
            {t("email")}
          </a>
        ) : null}
      </div>
    </Section>
  );
}

/** Where the order goes (SRS §6.4), with the server's Google Maps link for the pinned spot. */
export function DeliverySection({ order }: { order: Order }) {
  const t = adminT("Order.delivery");
  const { delivery } = order;
  const rows: [string, string | null | undefined][] = [
    [t("governorate"), delivery.governorate_name],
    [t("district"), delivery.district_name],
    [t("address"), delivery.address_line],
    [t("preferredPlace"), delivery.preferred_place],
    [t("notes"), delivery.notes],
  ];

  return (
    <Section title={t("title")} icon={Truck}>
      <dl className="space-y-2.5">
        {rows
          .filter(([, value]) => Boolean(value))
          .map(([label, value]) => (
            <div key={label}>
              <dt className="text-[0.8125rem] text-soft-foreground">{label}</dt>
              <dd className="font-medium whitespace-pre-line">{value}</dd>
            </div>
          ))}
      </dl>
      <a
        href={order.map_url}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(buttonVariants({ variant: "outline" }), "mt-4 h-10 w-full gap-1.5 rounded-lg bg-card sm:w-auto sm:px-4")}
      >
        <MapPin className="size-4" aria-hidden />
        {t("map")}
      </a>
    </Section>
  );
}

/** Pounds under a dollar amount (owner's design): 13px, text-2, tabular figures (Syp adds tabular-nums). */
const syp = "text-[0.8125rem] font-normal text-soft-foreground";

/** The lines as frozen at submission (SRS §6.4), the price type per line on wholesale orders, then the amounts. */
export function ItemsSection({ order }: { order: Order }) {
  const t = adminT("Order.items");

  return (
    <Section
      title={t("title")}
      icon={Package}
      end={<span className="rounded-full bg-tab-count px-2.5 py-0.5 text-xs font-semibold text-chip-ink">{t("count", { count: order.items.length })}</span>}
    >
      <ul className="divide-y divide-line">
        {order.items.map((item, index) => (
          <li key={`${item.product_id ?? "deleted"}-${index}`} className="flex gap-3 py-3 first:pt-0">
            <Thumb src={item.image?.sm} />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{item.product_name || t("deleted")}</p>
              {item.variant_label ? <p className="text-sm text-soft-foreground">{item.variant_label}</p> : null}
              <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-soft-foreground">
                <span dir="ltr" className="tabular-nums">
                  {t("qty", { qty: item.qty, price: formatPrice(item.unit_price) })}
                </span>
                {order.type === "wholesale" ? (
                  <span
                    className={cn(
                      "rounded-full px-2 py-[3px] text-xs/[1.4] font-semibold",
                      item.price_type === "wholesale" ? "bg-warning-soft text-warning" : "bg-tab-count text-chip-ink",
                    )}
                  >
                    {t(item.price_type)}
                  </span>
                ) : null}
              </p>
            </div>
            <span className="grid shrink-0 justify-items-end gap-0.5">
              <span dir="ltr" className="font-latin font-semibold tabular-nums">
                {formatPrice(item.line_total)}
              </span>
              <Syp value={item.line_total_syp} className={syp} />
            </span>
          </li>
        ))}
      </ul>

      <dl className="mt-3 space-y-1.5 rounded-lg bg-page p-3 text-sm sm:p-4">
        <Amount label={t("subtotal")} value={formatPrice(order.subtotal)} syp={order.subtotal_syp} />
        {order.coupon?.code ? (
          <Amount
            label={t("coupon", { code: order.coupon.code, pct: formatCouponDiscount(order.coupon) })}
            value={`-${formatPrice(order.discount_total)}`}
            syp={order.discount_total_syp}
            negative
          />
        ) : Number(order.discount_total) > 0 ? (
          <Amount label={t("discount")} value={`-${formatPrice(order.discount_total)}`} syp={order.discount_total_syp} negative />
        ) : null}
        {/* The governorate's fee at order time (REQ13 17); the total includes it. Older orders have none. */}
        {order.delivery_fee != null ? (
          <Amount
            label={t("delivery")}
            value={Number(order.delivery_fee) === 0 ? t("deliveryFree") : formatPrice(order.delivery_fee)}
            syp={Number(order.delivery_fee) === 0 ? null : order.delivery_fee_syp}
          />
        ) : null}
        <div className="flex items-start justify-between border-t border-line pt-2.5 text-base font-semibold">
          <dt>{t("total")}</dt>
          <dd className="grid justify-items-end gap-0.5">
            <span dir="ltr" className="font-latin text-xl font-bold text-foreground tabular-nums">
              {formatPrice(order.total)}
            </span>
            <Syp value={order.total_syp} className={syp} />
          </dd>
        </div>
      </dl>
      {order.exchange_rate ? (
        <p className="mt-2 text-xs text-soft-foreground">{t("rate", { rate: formatRate(order.exchange_rate) })}</p>
      ) : null}
    </Section>
  );
}

function Amount({ label, value, syp: sypValue, negative }: { label: string; value: string; syp: string | null | undefined; negative?: boolean }) {
  return (
    <div className="flex items-start justify-between text-soft-foreground">
      <dt>{label}</dt>
      <dd className="grid justify-items-end gap-0.5">
        <span dir="ltr" className="font-latin tabular-nums">
          {value}
        </span>
        <Syp value={sypValue} negative={negative} className={syp} />
      </dd>
    </div>
  );
}

/** Every status change: what, when, who, and why for rejections and cancellations (SRS §6.4). */
export function TimelineSection({ order }: { order: Order }) {
  const t = adminT("Order.timeline");
  const tStatus = adminT("Orders.status");
  // admin_timeline adds who made each change; the plain timeline is the same list without it.
  const entries: TimelineEntry[] = order.admin_timeline ?? order.timeline;

  return (
    <Section title={t("title")} icon={History}>
      <ol className="relative space-y-4 ps-5 before:absolute before:inset-y-1.5 before:start-1.5 before:w-px before:bg-line">
        {entries.map((entry, index) => {
          const { actor, actor_type: actorType } = entry;
          return (
            <li key={`${entry.at}-${index}`} className="relative">
              <span
                className={cn(
                  "absolute -start-5 top-1.5 size-3 rounded-full ring-4 ring-card",
                  index === entries.length - 1 ? "bg-primary" : "bg-line",
                )}
                aria-hidden
              />
              <p className={cn("font-medium", index === entries.length - 1 && "font-semibold")}>
                {entry.from_status ? t("to", { status: tStatus(entry.to_status) }) : t("created")}
              </p>
              <p className="text-sm text-soft-foreground">
                {formatDateTime(entry.at)}
                {actor?.name ? <> · {t("by", { name: actor.name })}</> : actorType ? <> · {t(`actor.${actorType}`)}</> : null}
              </p>
              {entry.reason ? <p className="mt-1 text-sm">{t("reason", { reason: entry.reason })}</p> : null}
            </li>
          );
        })}
      </ol>
    </Section>
  );
}

/** Staff-only notes (SRS §6.4): a form to add one, then the notes, newest as the server sends them. */
export function NotesSection({ order }: { order: Order }) {
  const t = adminT("Order.notes");

  return (
    <Section title={t("title")} icon={StickyNote}>
      <p className="-mt-1 mb-3 text-sm text-soft-foreground">{t("hint")}</p>
      <AddNoteForm orderId={order.id} />
      {order.notes.length === 0 ? (
        <p className="rounded-lg bg-page px-3 py-4 text-center text-sm text-soft-foreground">{t("empty")}</p>
      ) : (
        <ul className="space-y-3">
          {order.notes.map((note) => (
            <li key={note.id} className="rounded-lg bg-page px-3 py-2.5">
              <p className="whitespace-pre-line">{note.body}</p>
              <p className="mt-1 text-xs text-soft-foreground">
                {note.author.name ?? ""} · {formatDateTime(note.created_at)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
