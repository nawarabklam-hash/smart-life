import "server-only";
import { createTranslator } from "next-intl";
import ar from "@/messages/ar.json";
import en from "@/messages/en.json";
import { developer } from "@/lib/credit";
import { Html, html, safeUrl } from "./html";
import { button, color, layout, link, note, paragraph } from "./layout";
import type { EmailData, EmailEvent, EmailOrder } from "./schemas";

type Locale = "ar" | "en";
type Translator = ReturnType<typeof translator>;

function translator(locale: Locale) {
  return createTranslator({ locale, messages: locale === "ar" ? ar : en, namespace: "Emails" });
}

/** "order.out_for_delivery" -> "order_out_for_delivery": message keys cannot contain dots. */
const eventKeys = {
  "order.placed": "order_placed",
  "order.receipt_rejected": "order_receipt_rejected",
  "order.confirmed": "order_confirmed",
  "order.preparing": "order_preparing",
  "order.out_for_delivery": "order_out_for_delivery",
  "order.delivered": "order_delivered",
  "order.cancelled_by_admin": "order_cancelled_by_admin",
  "order.cancelled_by_customer": "order_cancelled_by_customer",
  "trader.application_received": "trader_application_received",
  "trader.approved": "trader_approved",
  "trader.rejected": "trader_rejected",
  "trader.suspended": "trader_suspended",
  "trader.reactivated": "trader_reactivated",
  "staff.invite": "staff_invite",
  "password.reset": "password_reset",
} as const satisfies Record<EmailEvent, string>;
const keyOf = (event: EmailEvent) => eventKeys[event];

/** Dates in Damascus time, Latin digits in both languages (CLAUDE.md, Digits). */
function formatDate(value: string | null | undefined, locale: Locale): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-SY-u-nu-latn" : "en-GB", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Asia/Damascus",
  }).format(date);
}

/**
 * Wraps a left-to-right run (phone, order number) in Unicode isolate marks (LRI ... PDI), so it keeps
 * its order inside Arabic text. Email clients drop CSS like unicode-bidi; these characters survive.
 */
const ltr = (value: string) => `\u2066${value}\u2069`;

/** Amounts arrive formatted by the API ("1,250.00 $"): shown as they are, left to right. */
const amount = (value: string | null | undefined) => html`<span dir="ltr" style="white-space:nowrap">${value ?? ""}</span>`;

/** The end side as a word: "text-align: end" is not read by older Outlook versions. */
const endSide = (locale: Locale) => (locale === "ar" ? "left" : "right");

function row(label: string, value: Html | string, locale: Locale, options: { strong?: boolean } = {}): Html {
  const weight = options.strong ? "700" : "400";
  return html`<tr>
<td style="padding:6px 0;font-size:15px;line-height:22px;color:${color.muted}">${label}</td>
<td style="padding:6px 0;font-size:15px;line-height:22px;font-weight:${weight};color:${color.fg};text-align:${endSide(locale)}">${value}</td>
</tr>`;
}

/** The order's number, date, products and totals, payment and delivery (SRS §8.1, "the order"). */
function orderSummary(order: EmailOrder, locale: Locale, t: Translator, options: { full: boolean }): Html {
  const date = formatDate(order.submitted_at, locale);
  const method = order.payment_method === "cod" || order.payment_method === "shamcash" ? t(`order.methods.${order.payment_method}`) : null;
  const delivery = order.delivery
    ? [order.delivery.governorate_name, order.delivery.district_name, order.delivery.address_line].filter(Boolean).join(locale === "ar" ? "، " : ", ")
    : "";
  const discounted = Boolean(order.discount_total_syp && Number(order.discount_total_syp) > 0);
  // Pounds only (REQ16): the number is shown as sent; an old order without an exchange rate has none.
  // The API words the unit in the recipient's language, so an Arabic email turns "SYP" into "ل.س".
  const unit = (value: string) => (locale === "ar" ? value.replace(/ SYP$/, " ل.س") : value);
  const pounds = (value: string | null | undefined) => amount(value ? unit(value) : t("order.priceUnavailable"));
  const deliveryFee =
    order.delivery_fee_syp == null ? t("order.deliveryByPhone") : Number(order.delivery_fee_syp) === 0 ? t("order.deliveryFree") : pounds(order.delivery_fee_syp_display);

  const items = options.full
    ? html`<p style="margin:20px 0 8px;font-size:15px;font-weight:700;color:${color.fg}">${t("order.items")}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
${order.items.map(
  (item) => html`<tr>
<td style="padding:8px 0;border-top:1px solid ${color.border};font-size:15px;line-height:22px;color:${color.fg}">
${item.name}${item.variant ? html`<br><span style="color:${color.muted}">${item.variant}</span>` : ""}
<br><span style="color:${color.muted}">${t("order.qty", { qty: item.qty })}</span>
</td>
<td style="padding:8px 0;border-top:1px solid ${color.border};font-size:15px;line-height:22px;text-align:${endSide(locale)};vertical-align:top">${pounds(item.line_total_syp_display)}</td>
</tr>`,
)}
</table>`
    : "";

  return html`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:16px 0 0">
${row(t("order.number"), html`<span dir="ltr">${ltr(order.number)}</span>`, locale, { strong: true })}
${date ? row(t("order.date"), date, locale) : ""}
${order.type === "wholesale" ? row(t("order.wholesale"), "✓", locale) : ""}
</table>
${items}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:12px 0 0;border-top:1px solid ${color.border}">
${options.full ? row(t("order.subtotal"), pounds(order.subtotal_syp_display), locale) : ""}
${options.full && discounted ? row(order.coupon_code ? t("order.coupon", { code: order.coupon_code }) : t("order.discount"), amount(`- ${unit(order.discount_total_syp_display ?? "")}`), locale) : ""}
${options.full ? row(t("order.deliveryFee"), deliveryFee, locale) : ""}
${row(t("order.total"), pounds(order.total_syp_display), locale, { strong: true })}
${method ? row(t("order.payment"), method, locale) : ""}
${options.full && delivery ? row(t("order.delivery"), delivery, locale) : ""}
</table>`;
}

/** The store's phone and WhatsApp, that replies reach the store (SRS §8.2), and who built it (owner's decision). */
function footer(data: EmailData, storeName: string, t: Translator): Html {
  const phone = data.store?.phone;
  const whatsapp = data.store?.whatsapp?.replace(/\D/g, "");
  const contact =
    phone || whatsapp
      ? html`<p style="margin:0 0 6px">${t("footer.contact", { store: storeName })}
${phone ? html` ${t("footer.phone")}: <a href="tel:${phone.replace(/[^\d+]/g, "")}" dir="ltr" style="color:${color.primary}">${ltr(phone)}</a>` : ""}
${whatsapp ? html` · ${t("footer.whatsapp")}: <a href="${safeUrl(`https://wa.me/${whatsapp}`)}" dir="ltr" style="color:${color.primary}">${ltr(`+${whatsapp}`)}</a>` : ""}</p>`
      : "";
  return html`${contact}<p style="margin:0">${t("footer.auto", { store: storeName })}</p>
<p style="margin:12px 0 0;font-size:12px"><a href="${safeUrl(developer.url)}" target="_blank" style="color:${color.muted};text-decoration:underline">${t("footer.credit", { name: developer.name })}</a></p>`;
}

/**
 * One email (SRS §8.1) as subject and HTML, in `locale` (the route decides it). Every order email carries
 * the order number and a "view order" button; the texts come from messages/{ar,en}.json (Emails).
 */
export function renderEmail(event: EmailEvent, locale: Locale, data: EmailData, siteUrl: string): { subject: string; html: string } {
  const t = translator(locale);
  const key = keyOf(event);
  const storeName = data.store?.name || "Smart Life";
  const name = data.recipient?.name;
  const order = data.order;
  const shop = data.trader?.shop_name ?? "";
  const reason = data.reason ? note(t("order.reason", { reason: data.reason })) : "";
  const greeting = paragraph(name ? t("greeting", { name }) : t("greetingNoName"));
  const storeHome = `${siteUrl.replace(/\/$/, "")}/${locale}`;

  const values = { number: order?.number ?? "", shop, store: storeName };
  const subject = t(`events.${key}.subject`, values);
  const title = t(`events.${key}.title`, values);
  const intro = t(`events.${key}.intro`, values);

  let body: Html;
  switch (event) {
    case "order.placed":
      body = html`${greeting}${paragraph(intro)}${paragraph(
        order?.payment_method === "shamcash" ? t("events.order_placed.nextShamcash") : t("events.order_placed.nextCod"),
      )}${order ? orderSummary(order, locale, t, { full: true }) : ""}${button(t("order.view"), data.links?.order)}`;
      break;
    case "order.receipt_rejected":
      body = html`${greeting}${paragraph(intro)}${reason}${paragraph(t("events.order_receipt_rejected.after"))}${
        order ? orderSummary(order, locale, t, { full: false }) : ""
      }${button(t("events.order_receipt_rejected.action"), data.links?.order)}`;
      break;
    case "order.confirmed":
    case "order.preparing":
    case "order.out_for_delivery":
      body = html`${greeting}${paragraph(intro)}${order ? orderSummary(order, locale, t, { full: false }) : ""}${button(
        t("order.view"),
        data.links?.order,
      )}`;
      break;
    case "order.delivered":
      body = html`${greeting}${paragraph(intro)}${order ? orderSummary(order, locale, t, { full: false }) : ""}${button(
        t("order.view"),
        data.links?.order,
      )}${link(t("events.order_delivered.warranty"), data.links?.warranty)}`;
      break;
    case "order.cancelled_by_admin":
      body = html`${greeting}${paragraph(intro)}${reason}${
        data.refund_notice ? note(t("events.order_cancelled_by_admin.refund")) : ""
      }${order ? orderSummary(order, locale, t, { full: false }) : ""}${button(t("order.view"), data.links?.order)}`;
      break;
    case "order.cancelled_by_customer":
      body = html`${greeting}${paragraph(intro)}${
        order?.payment_method === "shamcash" ? note(t("events.order_cancelled_by_customer.refund")) : ""
      }${order ? orderSummary(order, locale, t, { full: false }) : ""}${button(t("order.view"), data.links?.order)}`;
      break;
    case "trader.application_received":
      body = html`${greeting}${paragraph(intro)}`;
      break;
    case "trader.approved":
    case "trader.reactivated":
      body = html`${greeting}${paragraph(intro)}${button(t(event === "trader.approved" ? "events.trader_approved.action" : "events.trader_reactivated.action"), storeHome)}`;
      break;
    case "trader.rejected":
      body = html`${greeting}${paragraph(intro)}${reason}${paragraph(t("events.trader_rejected.after"))}${button(
        t("events.trader_rejected.action"),
        data.links?.trader_account,
      )}`;
      break;
    case "trader.suspended":
      body = html`${greeting}${paragraph(intro)}${reason}${paragraph(t("events.trader_suspended.after"))}${button(
        t("events.trader_suspended.action"),
        data.links?.trader_account,
      )}`;
      break;
    case "staff.invite":
      body = html`${greeting}${paragraph(intro)}${button(t("events.staff_invite.action"), data.links?.set_password)}${paragraph(
        t("events.staff_invite.expires", { hours: data.expires_in_hours ?? 48 }),
        { muted: true },
      )}`;
      break;
    case "password.reset":
      body = html`${greeting}${paragraph(intro)}${button(t("events.password_reset.action"), data.links?.reset)}${paragraph(
        t("events.password_reset.expires", { minutes: data.expires_in_minutes ?? 60 }),
        { muted: true },
      )}`;
      break;
  }

  return {
    subject,
    html: layout({ locale, siteUrl, storeName, preheader: intro, title, body, footer: footer(data, storeName, t) }),
  };
}
