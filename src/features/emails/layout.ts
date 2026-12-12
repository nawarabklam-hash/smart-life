import { Html, html, safeUrl } from "./html";

/**
 * The store's design tokens (styles/globals.css), copied as hex: email clients read neither CSS
 * variables nor stylesheets, so every style is inline here (the one place outside the API-colour
 * rule where hex values and inline styles are allowed).
 */
export const color = {
  fg: "#231f20",
  muted: "#737272",
  primary: "#007eb5",
  onPrimary: "#ffffff",
  brandSoft: "#e5f7ff",
  surface: "#ffffff",
  page: "#f6f7f8",
  border: "#e3e3e3",
  danger: "#c62828",
} as const;

/** System fonts only: email clients do not load web fonts reliably. Both scripts are covered. */
const font = "'Segoe UI', Tahoma, Arial, 'Helvetica Neue', sans-serif";

export type Layout = {
  locale: "ar" | "en";
  siteUrl: string;
  storeName: string;
  /** Shown in the inbox list next to the subject, hidden in the email itself. */
  preheader: string;
  title: string;
  body: Html;
  footer: Html;
};

/** A full-width primary button. Tables, not flex: older Outlook versions need them. */
export function button(label: string, url: string | null | undefined): Html {
  return html`<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 8px">
<tr><td style="border-radius:8px;background:${color.primary}">
<a href="${safeUrl(url)}" target="_blank" style="display:inline-block;padding:12px 24px;font-family:${font};font-size:16px;font-weight:600;line-height:24px;color:${color.onPrimary};text-decoration:none;border-radius:8px">${label}</a>
</td></tr></table>`;
}

/** A plain text link (a second action, e.g. the warranty policy). */
export function link(label: string, url: string | null | undefined): Html {
  return html`<p style="margin:12px 0 0"><a href="${safeUrl(url)}" target="_blank" style="color:${color.primary};font-weight:600;text-decoration:underline">${label}</a></p>`;
}

export function paragraph(text: string, options: { muted?: boolean } = {}): Html {
  return html`<p style="margin:0 0 12px;font-size:16px;line-height:26px;color:${options.muted ? color.muted : color.fg}">${text}</p>`;
}

/** A light blue box for what matters most in the email (a reason, a refund note). */
export function note(text: string): Html {
  return html`<p style="margin:16px 0;padding:12px 16px;border-radius:8px;background:${color.brandSoft};font-size:15px;line-height:24px;color:${color.fg};white-space:pre-line">${text}</p>`;
}

/**
 * The one email template (SRS §8.2): the store's logo, the content, and the store's contact details.
 * Arabic is right to left, English left to right. Tables for layout, max 600px, inline styles only.
 */
export function layout({ locale, siteUrl, storeName, preheader, title, body, footer }: Layout): string {
  const dir = locale === "ar" ? "rtl" : "ltr";
  const align = locale === "ar" ? "right" : "left";
  const logo = `${siteUrl.replace(/\/$/, "")}/email/logo.png`;

  return `<!doctype html>${html`<html lang="${locale}" dir="${dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${title}</title>
</head>
<body style="margin:0;padding:0;background:${color.page}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${preheader}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${color.page}">
<tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" dir="${dir}" style="max-width:600px;background:${color.surface};border:1px solid ${color.border};border-radius:12px;font-family:${font};text-align:${align};color:${color.fg}">
<tr><td align="center" style="padding:28px 24px 8px">
<a href="${safeUrl(siteUrl)}" target="_blank"><img src="${logo}" width="96" height="84" alt="${storeName}" style="display:block;border:0;width:96px;height:auto"></a>
</td></tr>
<tr><td style="padding:16px 28px 28px">
<h1 style="margin:0 0 16px;font-size:22px;line-height:32px;font-weight:700;color:${color.fg}">${title}</h1>
${body}
</td></tr>
<tr><td style="padding:20px 28px;border-top:1px solid ${color.border};font-size:13px;line-height:21px;color:${color.muted}">
${footer}
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`}`;
}
