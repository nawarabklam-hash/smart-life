import { getTranslations } from "next-intl/server";
import type { PublicSettings } from "@/features/settings/services";
import type { AppLocale } from "@/i18n/routing";
import { formatRate, formatStoreDateTime } from "@/lib/format";

/**
 * "1$ = 155 ل.س · آخر تحديث …" from the public settings (FX1). Nothing at all before the first
 * rate (`exchange_rate` null). The rate comes from the server as is: only formatted here.
 */
export async function ExchangeRate({ currency, locale }: { currency: PublicSettings["currency"]; locale: AppLocale }) {
  if (!currency.exchange_rate) return null;
  const t = await getTranslations("Shell.rate");
  return (
    <p className="text-sm text-fg-muted">
      <span className="sr-only">{t("label")}: </span>
      <span dir="ltr" className="font-medium text-fg">
        1$ = {formatRate(currency.exchange_rate)}
      </span>{" "}
      {t("unit")}
      {currency.updated_at ? <> · {t("updated", { time: formatStoreDateTime(currency.updated_at, locale) })}</> : null}
    </p>
  );
}
