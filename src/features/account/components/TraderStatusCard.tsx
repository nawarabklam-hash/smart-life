import { BadgeCheck, Ban, Clock, XCircle } from "lucide-react";
import { getTranslations } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { formatStoreDate } from "@/lib/format";
import { card } from "@/components/ui/card-styles";
import { cn } from "@/lib/utils";
import type { TraderProfile } from "../session";

const tones = {
  pending: { Icon: Clock, box: "border-border bg-surface shadow-card dark:bg-surface-muted dark:shadow-none", icon: "text-fg-muted" },
  approved: { Icon: BadgeCheck, box: "border-success/40 bg-success/10", icon: "text-success" },
  rejected: { Icon: XCircle, box: "border-danger/40 bg-danger/10", icon: "text-danger" },
  suspended: { Icon: Ban, box: "border-danger/40 bg-danger/10", icon: "text-danger" },
} as const;

/**
 * The trader request's status (GET /me/trader), with the reason of the last rejection or
 * suspension as the server wrote it, and the shop details that were sent.
 */
export async function TraderStatusCard({ profile, locale }: { profile: TraderProfile; locale: AppLocale }) {
  const t = await getTranslations("Account.trader");
  const { Icon, box, icon } = tones[profile.status];
  const text = profile.status === "rejected" ? null : t(`status.${profile.status}Text`);
  const place = [profile.governorate.name, profile.district?.name ?? profile.district_other].filter(Boolean).join(locale === "ar" ? "، " : ", ");

  return (
    <div className="flex flex-col gap-5">
      <div role="status" className={cn("flex gap-3 rounded-2xl border p-4", box)}>
        <Icon className={cn("mt-0.5 size-6 shrink-0", icon)} aria-hidden />
        <div className="flex flex-col gap-1">
          <p className="font-bold text-fg">{t(`status.${profile.status}`)}</p>
          {text ? <p className="text-sm/6 text-fg">{text}</p> : null}
          {profile.last_reason && (profile.status === "rejected" || profile.status === "suspended") ? (
            <p className="text-sm/6 text-fg">
              <span className="font-semibold">{t("status.reason")}</span> {profile.last_reason}
            </p>
          ) : null}
        </div>
      </div>

      <dl className={cn(card, "grid gap-x-6 gap-y-3 p-5 text-sm sm:grid-cols-[auto_1fr] sm:p-6")}>
        <dt className="text-fg-muted">{t("shopName")}</dt>
        <dd className="font-semibold text-fg">{profile.shop_name}</dd>
        <dt className="text-fg-muted">{t("place")}</dt>
        <dd className="text-fg">{place}</dd>
        <dt className="text-fg-muted">{t("address")}</dt>
        <dd className="text-fg">{profile.address}</dd>
        <dt className="text-fg-muted">{t("crImage")}</dt>
        <dd className="text-fg">{profile.has_cr_image ? t("crYes") : t("crNo")}</dd>
        {profile.submitted_at ? (
          <>
            <dt className="text-fg-muted">{t("submittedAt")}</dt>
            <dd className="text-fg">{formatStoreDate(profile.submitted_at, locale)}</dd>
          </>
        ) : null}
      </dl>
    </div>
  );
}
