"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Check, CircleDot, Copy, Link2, Mail, MapPin, MessageCircle, Phone, PanelBottom } from "lucide-react";
import { GroupHead } from "@/components/admin/GroupHead";
import { Badge } from "@/components/admin/Badge";
import { cn } from "@/lib/utils";
import { contactWhatsapp, socialNetworks, type ContactForm } from "../schemas";
import { SocialIcon } from "./SocialIcon";

const card = "grid gap-3 rounded-xl border border-line bg-card p-4 sm:p-5";

/**
 * "Status": whether the page shows in the store footer, and when it was last saved. A page shows once
 * it has content (an empty one stays out of the footer); there is no on / off switch yet (backend
 * request: a page's own visibility).
 */
export function StatusCard({ shown, contact, updated }: { shown: boolean; contact: boolean; updated?: string }) {
  const t = useTranslations("Pages.form.status");
  return (
    <section className={card} aria-labelledby="page-status">
      <GroupHead icon={CircleDot} id="page-status" title={t("title")} />
      <div>
        <Badge tone={shown ? "success" : "warning"} dot>
          {shown ? t("shown") : t("empty")}
        </Badge>
      </div>
      {shown ? null : <p className="text-[0.8125rem] text-soft-foreground">{contact ? t("emptyHintContact") : t("emptyHint")}</p>}
      <p className="text-xs text-soft-foreground">{updated ? t("updated", { date: updated }) : t("neverSaved")}</p>
    </section>
  );
}

/** "Page link": the page's path in the store, left to right, and a button that copies the full link. */
export function LinkCard({ path, url }: { path: string; url: string }) {
  const t = useTranslations("Pages.form.link");
  const [copied, setCopied] = useState(false);
  return (
    <section className={card} aria-labelledby="page-link">
      <GroupHead icon={Link2} id="page-link" title={t("title")} />
      <div className="flex items-center gap-2 rounded-lg bg-muted px-3 py-2">
        <bdi dir="ltr" className="min-w-0 flex-1 truncate font-mono text-sm">
          {path}
        </bdi>
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard.writeText(url).then(() => {
              setCopied(true);
              window.setTimeout(() => setCopied(false), 2000);
            });
          }}
          aria-label={t("copy")}
          className="flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-card px-2.5 text-sm font-medium text-sec-solid ring-1 ring-line hover:bg-sec-tint focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
          <span aria-live="polite">{copied ? t("copied") : t("copy")}</span>
        </button>
      </div>
    </section>
  );
}

/**
 * "Preview in the store footer" (contact page, owner's design): phone, WhatsApp, address and the
 * social marks on the footer's dark colour, following the form as it is typed.
 */
export function FooterPreview({ contact }: { contact: ContactForm }) {
  const t = useTranslations("Pages.form.footer");
  const whatsapp = contactWhatsapp(contact);
  const networks = socialNetworks.filter((network) => contact.social[network].trim() !== "");
  const lines = [
    { key: "phone", icon: Phone, text: contact.phone.trim() },
    { key: "whatsapp", icon: MessageCircle, text: whatsapp },
    { key: "email", icon: Mail, text: contact.email.trim() },
    { key: "address", icon: MapPin, text: contact.address_ar.trim() },
  ].filter((line) => line.text !== "");

  return (
    <section className={card} aria-labelledby="page-footer">
      <GroupHead icon={PanelBottom} id="page-footer" title={t("title")} />
      <div className="rounded-lg bg-stat-ink p-4 text-footer-ink">
        <p className="mb-2.5 text-sm font-semibold text-white">{t("contact")}</p>
        {lines.length === 0 && networks.length === 0 ? <p className="text-[0.8125rem]">{t("empty")}</p> : null}
        <ul className="grid gap-2 text-[0.8125rem]">
          {lines.map(({ key, icon: Icon, text }) => (
            <li key={key} className="flex items-center gap-2">
              <Icon className="size-4 shrink-0" aria-hidden />
              <bdi dir={key === "address" ? undefined : "ltr"} className={cn("min-w-0 truncate", key !== "address" && "font-latin")}>
                {text}
              </bdi>
            </li>
          ))}
        </ul>
        {networks.length > 0 ? (
          <div className="mt-3 flex gap-2">
            {networks.map((network) => (
              <span key={network} className="flex size-8 items-center justify-center rounded-full bg-white/10">
                <SocialIcon network={network} className="size-4" />
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
