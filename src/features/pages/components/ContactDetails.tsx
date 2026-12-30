import { Clock, Mail, MapPin, Phone, type LucideIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { BrandIcon } from "@/components/ui/BrandIcon";
import { buttonStyles } from "@/components/ui/button-styles";
import type { PublicSettings } from "@/features/settings/services";
import { whatsappChannelUrl } from "@/lib/channels";
import { phoneLink, whatsappLink } from "@/lib/links";

const textLink = "rounded-sm font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

/**
 * The contact page's card (SRS §7.2, screen 16): the store's own details from the panel's "Contact
 * us" page. Call and WhatsApp buttons first, then phone, email, address with its map link and
 * opening hours, then the store's channels to follow (owner, 2026-12-30): WhatsApp's, and Telegram's
 * when the panel has its link. An empty detail is left out.
 */
export async function ContactDetails({ store }: { store: PublicSettings["store"] }) {
  const t = await getTranslations("StaticPage.contact");
  const call = phoneLink(store.phone);
  const whatsapp = whatsappLink(store.whatsapp);
  const hasRows = Boolean(call || store.email || store.address || store.map_url || store.hours);
  const channels = [
    { network: "whatsapp", url: whatsappChannelUrl, label: t("whatsappChannel") },
    { network: "telegram", url: store.social?.telegram, label: t("telegramChannel") },
  ].filter((channel) => Boolean(channel.url));

  return (
    <section aria-label={t("title")} className="mt-6 rounded-card border border-border bg-surface p-4 lg:p-6">
      {call || whatsapp ? (
        <div className="flex flex-wrap gap-3">
          {call ? (
            <a href={call} className={buttonStyles({ className: "flex-1 sm:flex-none" })}>
              <Phone className="size-5" aria-hidden />
              {t("call")}
            </a>
          ) : null}
          {whatsapp ? (
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={buttonStyles({ variant: "secondary", className: "flex-1 sm:flex-none" })}>
              <BrandIcon name="whatsapp" />
              {t("whatsapp")}
            </a>
          ) : null}
        </div>
      ) : null}
      {hasRows ? (
        <dl className="divide-y divide-border not-first:mt-4">
          {call ? (
            <Row icon={Phone} label={t("phone")}>
              <a href={call} dir="ltr" className={textLink}>
                {store.phone}
              </a>
            </Row>
          ) : null}
          {store.email ? (
            <Row icon={Mail} label={t("email")}>
              <a href={`mailto:${store.email}`} dir="ltr" className={`${textLink} break-all`}>
                {store.email}
              </a>
            </Row>
          ) : null}
          {store.address || store.map_url ? (
            <Row icon={MapPin} label={t("address")}>
              {store.address ? <p className="whitespace-pre-line">{store.address}</p> : null}
              {store.map_url ? (
                <a href={store.map_url} target="_blank" rel="noopener noreferrer" className={`${textLink} inline-flex min-h-11 items-center`}>
                  {t("openMap")}
                </a>
              ) : null}
            </Row>
          ) : null}
          {store.hours ? (
            <Row icon={Clock} label={t("hours")}>
              <p className="whitespace-pre-line">{store.hours}</p>
            </Row>
          ) : null}
        </dl>
      ) : null}
      {channels.length > 0 ? (
        <div className="not-first:mt-4 not-first:border-t not-first:border-border not-first:pt-4">
          <h2 className="text-sm text-fg-muted">{t("channels")}</h2>
          <ul className="mt-3 flex flex-wrap gap-3">
            {channels.map(({ network, url, label }) => (
              <li key={network} className="flex flex-1 sm:flex-none">
                <a href={url} target="_blank" rel="noopener noreferrer" className={buttonStyles({ variant: "secondary", className: "w-full whitespace-nowrap" })}>
                  <BrandIcon name={network} coloured />
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

function Row({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[1.25rem_1fr] gap-x-3 py-3 last:pb-0">
      <dt className="contents">
        <Icon className="mt-0.5 size-5 text-brand" aria-hidden />
        <span className="text-sm text-fg-muted">{label}</span>
      </dt>
      <dd className="col-start-2 mt-0.5 min-w-0 text-base">{children}</dd>
    </div>
  );
}
