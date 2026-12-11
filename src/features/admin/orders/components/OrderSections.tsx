import Link from "next/link";
import {
  History,
  Mail,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Printer,
  ShieldAlert,
  StickyNote,
  Truck,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { BackLink } from "@/components/admin/BackLink";
import { buttonVariants } from "@/components/admin/ui/button";
import { adminT } from "@/features/admin/i18n";
import { formatDateTime, formatPrice, formatRate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AdminOrderDetail } from "../schemas";
import { AddNoteForm } from "./AddNoteForm";
import { Thumb } from "@/components/admin/Thumb";
import { OrderActions } from "./OrderActions";
import { OrderStatusBadge } from "@/components/admin/OrderStatusBadge";
import { Syp } from "./Syp";

type Order = AdminOrderDetail;
type TimelineEntry = NonNullable<Order["admin_timeline"]>[number];

/** A titled block of the order page. */
export function Section({
  title,
  icon: Icon,
  children,
  className,
}: {
  title: string;
  icon: LucideIcon;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-xl p-4 ring-1 ring-foreground/10 sm:p-5", className)}>
      <h2 className="mb-3 flex items-center gap-2 text-base font-semibold">
        <Icon className="size-5 text-primary" aria-hidden />
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Order number, status, type, payment and date; plus the warnings that must be seen first. */
export function OrderHeader({ order }: { order: Order }) {
  const t = adminT("Order");
  const tOrders = adminT("Orders");

  return (
    <header className="space-y-3">
      <BackLink list="/admin/orders" label={t("back")} />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h1 className="text-2xl/8 font-semibold">
          <bdi dir="ltr" className="font-mono">
            {order.number}
          </bdi>
        </h1>
        <OrderStatusBadge status={order.status} className="h-7 px-3 text-sm/none" />
        {/* The A5 delivery slip opens in its own tab, so the order page stays where it was. */}
        <Link
          href={`/admin/orders/${order.id}/print`}
          target="_blank"
          className={cn(buttonVariants({ variant: "outline" }), "ms-auto h-9 gap-1.5 rounded-lg px-3")}
        >
          <Printer className="size-4" aria-hidden />
          {adminT("Order.print")("button")}
        </Link>
      </div>
      <p className="flex flex-wrap gap-x-2 text-sm text-soft-foreground">
        <span>{tOrders(`type.${order.type}`)}</span>
        <span aria-hidden>·</span>
        <span>{tOrders(`payment.${order.payment_method}`)}</span>
        <span aria-hidden>·</span>
        <span>{t("submittedAt", { date: formatDateTime(order.submitted_at) })}</span>
      </p>

      {order.is_fraud ? <Alert>{t("fraud")}</Alert> : null}
      {order.status === "CANCELLED" && order.cancel_reason ? (
        <Alert tone="muted">
          {t("cancelled", {
            by: order.cancelled_by ? t(`cancelledBy.${order.cancelled_by}`) : t("cancelledBy.admin"),
            reason: order.cancel_reason,
          })}
        </Alert>
      ) : null}
      {/* refund_due covers refund_notice (accepted receipt) and a receipt still pending at cancel (AUDIT1). */}
      {(order.refund_due ?? order.refund_notice) ? <Alert>{t("refundDue")}</Alert> : null}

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
    </header>
  );
}

function Alert({ children, tone = "danger" }: { children: React.ReactNode; tone?: "danger" | "muted" }) {
  return (
    <p
      role="alert"
      className={cn(
        "flex items-start gap-2 rounded-lg px-3 py-2.5 text-sm/6 font-medium",
        tone === "danger" ? "bg-danger-soft text-danger" : "bg-muted text-soft-foreground",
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
  const action = cn(buttonVariants({ variant: "outline" }), "h-10 flex-1 gap-1.5 rounded-lg px-3 sm:flex-none");

  return (
    <Section title={t("title")} icon={UserRound}>
      {order.phone_matches_blocked ? (
        <p role="alert" className="mb-3 flex items-start gap-2 rounded-lg bg-danger-soft px-3 py-2.5 text-sm/6 font-medium text-danger">
          <ShieldAlert className="mt-0.5 size-4.5 shrink-0" aria-hidden />
          {t("blocked")}
        </p>
      ) : null}
      <p className="font-semibold">
        {profileHref ? (
          <Link href={profileHref} className="text-primary hover:underline">
            {order.customer.name}
          </Link>
        ) : (
          order.customer.name
        )}
      </p>
      <p className="mt-0.5 text-soft-foreground">
        <bdi dir="ltr" className="tabular-nums">
          {order.customer.phone}
        </bdi>
      </p>
      {order.customer.email ? (
        <p className="mt-0.5 truncate text-sm text-soft-foreground">
          <bdi dir="ltr">{order.customer.email}</bdi>
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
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
              <dt className="text-sm text-soft-foreground">{label}</dt>
              <dd className="whitespace-pre-line">{value}</dd>
            </div>
          ))}
      </dl>
      <a
        href={order.map_url}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(buttonVariants({ variant: "outline" }), "mt-4 h-10 w-full gap-1.5 rounded-lg sm:w-auto sm:px-4")}
      >
        <MapPin className="size-4" aria-hidden />
        {t("map")}
      </a>
    </Section>
  );
}

/** The lines as frozen at submission (SRS §6.4), the price type per line on wholesale orders, then the amounts. */
export function ItemsSection({ order }: { order: Order }) {
  const t = adminT("Order.items");

  return (
    <Section title={t("title")} icon={Package}>
      <ul className="divide-y">
        {order.items.map((item, index) => (
          <li key={`${item.product_id ?? "deleted"}-${index}`} className="flex gap-3 py-3 first:pt-0">
            <Thumb src={item.image?.sm} />
            <div className="min-w-0 flex-1">
              <p className="font-medium">{item.product_name || t("deleted")}</p>
              {item.variant_label ? <p className="text-sm text-soft-foreground">{item.variant_label}</p> : null}
              <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-soft-foreground">
                <span dir="ltr" className="tabular-nums">
                  {t("qty", { qty: item.qty, price: formatPrice(item.unit_price) })}
                </span>
                {order.type === "wholesale" ? (
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-xs font-semibold",
                      item.price_type === "wholesale" ? "bg-sidebar-accent text-info" : "bg-muted text-soft-foreground",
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
              <Syp value={item.line_total_syp} className="text-xs text-soft-foreground" />
            </span>
          </li>
        ))}
      </ul>

      <dl className="mt-3 space-y-1.5 border-t pt-3 text-sm">
        <Amount label={t("subtotal")} value={formatPrice(order.subtotal)} syp={order.subtotal_syp} />
        {order.coupon?.code ? (
          <Amount
            label={t("coupon", { code: order.coupon.code, pct: order.coupon.pct ?? "" })}
            value={`-${formatPrice(order.discount_total)}`}
            syp={order.discount_total_syp}
            negative
          />
        ) : Number(order.discount_total) > 0 ? (
          <Amount label={t("discount")} value={`-${formatPrice(order.discount_total)}`} syp={order.discount_total_syp} negative />
        ) : null}
        <div className="flex items-start justify-between pt-1.5 text-base font-semibold">
          <dt>{t("total")}</dt>
          <dd className="grid justify-items-end gap-0.5">
            <span dir="ltr" className="font-latin text-lg text-primary tabular-nums">
              {formatPrice(order.total)}
            </span>
            <Syp value={order.total_syp} className="text-[0.9375rem] font-semibold text-foreground" />
          </dd>
        </div>
      </dl>
      {order.exchange_rate ? (
        <p className="mt-2 text-xs text-soft-foreground">{t("rate", { rate: formatRate(order.exchange_rate) })}</p>
      ) : null}
    </Section>
  );
}

function Amount({ label, value, syp, negative }: { label: string; value: string; syp: string | null | undefined; negative?: boolean }) {
  return (
    <div className="flex items-start justify-between text-soft-foreground">
      <dt>{label}</dt>
      <dd className="grid justify-items-end gap-0.5">
        <span dir="ltr" className="font-latin tabular-nums">
          {value}
        </span>
        <Syp value={syp} negative={negative} className="text-xs" />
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
      <ol className="relative space-y-4 ps-5 before:absolute before:inset-y-1.5 before:start-1.5 before:w-px before:bg-border">
        {entries.map((entry, index) => {
          const { actor, actor_type: actorType } = entry;
          return (
            <li key={`${entry.at}-${index}`} className="relative">
              <span
                className={cn(
                  "absolute -start-5 top-1.5 size-3 rounded-full ring-4 ring-background",
                  index === entries.length - 1 ? "bg-primary" : "bg-border",
                )}
                aria-hidden
              />
              <p className="font-medium">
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
        <p className="rounded-lg bg-muted px-3 py-4 text-center text-sm text-soft-foreground">{t("empty")}</p>
      ) : (
        <ul className="space-y-3">
          {order.notes.map((note) => (
            <li key={note.id} className="rounded-lg bg-muted/70 px-3 py-2.5">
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
