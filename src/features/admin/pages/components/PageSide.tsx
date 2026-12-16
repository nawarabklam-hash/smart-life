"use client";

import { useTranslations } from "next-intl";
import { CircleDot, Mail, MapPin, MessageCircle, Phone, PanelBottom } from "lucide-react";
import { GroupHead } from "@/components/admin/GroupHead";
import { Controller, type Control } from "react-hook-form";
import { SwitchRow } from "@/components/admin/FormParts";
import { cn } from "@/lib/utils";
import { contactWhatsapp, socialNetworks, type ContactForm, type PageForm } from "../schemas";
import { SocialIcon } from "./SocialIcon";

const card = "grid gap-3 rounded-xl border border-line bg-card p-4 sm:p-5";

/**
 * "Status" (REQ13 11, 12, 14): the page's own on / off (saved with the page), whether the store shows
 * "last updated", and who saved it last and when. An empty page stays out of the store even when on;
 * the server turns a page on by itself the first time it is saved with content.
 */
export function StatusCard({
  control,
  empty,
  contact,
  updated,
  updatedBy,
}: {
  control: Control<PageForm>;
  empty: boolean;
  contact: boolean;
  updated?: string;
  updatedBy?: string;
}) {
  const t = useTranslations("Pages.form.status");
  return (
    <section className={card} aria-labelledby="page-status">
      <GroupHead icon={CircleDot} id="page-status" title={t("title")} />
      <Controller
        control={control}
        name="is_visible"
        render={({ field }) => (
          <SwitchRow label={t("visible")} hint={t("visibleHint")} on={t("shown")} off={t("hidden")} checked={field.value} onChange={field.onChange} />
        )}
      />
      {empty ? (
        <p className="rounded-lg bg-warning-soft px-3 py-2 text-[0.8125rem] font-medium text-warning">
          {contact ? t("emptyHintContact") : t("emptyHint")}
        </p>
      ) : null}
      <Controller
        control={control}
        name="show_updated_at"
        render={({ field }) => (
          <SwitchRow
            label={t("showUpdated")}
            hint={t("showUpdatedHint")}
            on={t("showUpdatedOn")}
            off={t("showUpdatedOff")}
            checked={field.value}
            onChange={field.onChange}
          />
        )}
      />
      <p className="text-xs text-soft-foreground">
        {updated ? (updatedBy ? t("updatedBy", { date: updated, name: updatedBy }) : t("updated", { date: updated })) : t("neverSaved")}
      </p>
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
