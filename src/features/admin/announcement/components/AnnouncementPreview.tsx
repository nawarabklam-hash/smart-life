"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Eye } from "lucide-react";
import { AnnouncementView } from "@/components/announcement/AnnouncementView";
import { GroupIcon, groupHeadClass } from "@/components/admin/GroupHead";
import { LangSwitch, type Lang } from "@/components/admin/LangSwitch";
import { announcementLimits as limits, isHexColor } from "@/lib/announcement";
import type { AnnouncementForm } from "../schemas";

/**
 * The bar exactly as the store draws it (the same component), from the form as it is now, saved or
 * not. Links do nothing here. A colour still being typed keeps the last whole one.
 */
export function AnnouncementPreview({ values }: { values: AnnouncementForm }) {
  const t = useTranslations("Announcement.preview");
  const [lang, setLang] = useState<Lang>("ar");
  const background = useLastColor(values.background_color);
  const color = useLastColor(values.text_color);

  const messages = values.messages
    .map((message) => (lang === "ar" ? message.text_ar : message.text_en).trim())
    .filter((text) => text !== "")
    .map((text) => ({ text, target: null }));
  const badge = values.badge_visible ? (lang === "ar" ? values.badge_ar : values.badge_en).trim() || null : null;

  return (
    <section className="grid min-w-0 gap-3 rounded-xl border border-line bg-card p-4 shadow-sm sm:sticky sm:top-2 sm:z-10 sm:p-5">
      <div className={groupHeadClass}>
        <GroupIcon icon={Eye} />
        <div className="min-w-0 flex-1">
          <h2 className="text-[0.9375rem]/6 font-semibold text-title">{t("title")}</h2>
          <p className="text-[0.8125rem] text-soft-foreground">{t("hint")}</p>
        </div>
        <LangSwitch lang={lang} onChange={setLang} label={t("lang")} names={{ ar: t("ar"), en: t("en") }} />
      </div>
      {messages.length > 0 ? (
        <div className="min-w-0 overflow-hidden rounded-lg">
          <AnnouncementView
            key={lang}
            messages={messages}
            badge={badge}
            background={background}
            color={color}
            speed={clamp(values.speed, limits.speed)}
            gap={clamp(values.gap, limits.gap)}
            direction={values.direction}
            pauseOnHover={values.pause_on_hover}
            locale={lang}
            label={t("title")}
            close={values.closable ? { label: t("close") } : undefined}
          />
        </div>
      ) : (
        <p className="rounded-lg border border-dashed border-line px-3 py-3.5 text-center text-sm text-soft-foreground">{t(`empty.${lang}`)}</p>
      )}
      {values.is_active ? null : <p className="text-sm text-soft-foreground">{t("off")}</p>}
    </section>
  );
}

const clamp = (value: number, { min, max }: { min: number; max: number }) => Math.min(max, Math.max(min, value || min));

function useLastColor(value: string): string {
  const [last, setLast] = useState(value);
  const next = isHexColor(value) ? value : last;
  if (next !== last) setLast(next);
  return next;
}
