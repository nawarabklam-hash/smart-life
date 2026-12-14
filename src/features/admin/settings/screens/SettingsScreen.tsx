import { Settings } from "lucide-react";
import { SectionHeader } from "@/components/admin/SectionHeader";
import { adminT } from "@/features/admin/i18n";
import { ExchangeRateForm } from "../components/ExchangeRateForm";
import { PaymentSettingsForm } from "../components/PaymentSettingsForm";
import { ShamcashSettingsForm } from "../components/ShamcashSettingsForm";
import { StoreSettingsForm } from "../components/StoreSettingsForm";
import { settingsToken } from "../load";
import { getSettings } from "../services";

const sections = ["store", "payments", "shamcash", "exchange"] as const;
const anchors = { store: "store", payments: "payments", shamcash: "shamcash", exchange: "exchange-rate" } as const;

/**
 * /admin/settings (SRS §6.12, the owner's): store information, payment methods, Sham Cash and the
 * exchange rate (FX1). Each group is its own form with its own save; the links at the top jump to them.
 */
export async function SettingsScreen() {
  const t = adminT("Settings");
  const token = await settingsToken();
  const { store, payments, shamcash, exchange } = await getSettings(token);

  return (
    <div data-page="themed" className="animate-page-in mx-auto max-w-3xl space-y-5">
      <div className="space-y-3">
        <SectionHeader icon={Settings} title={t("title")} description={t("intro")} />
        <nav aria-label={t("title")} className="-m-1 overflow-x-auto p-1">
          <ul className="flex w-max gap-2">
            {sections.map((section) => (
              <li key={section}>
                <a
                  href={`#${anchors[section]}`}
                  className="inline-flex h-9 items-center rounded-full bg-brand-soft px-3.5 text-sm font-semibold whitespace-nowrap text-primary ring-1 ring-primary/25 transition-colors duration-300 hover:bg-primary hover:text-primary-foreground focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                >
                  {t(`sections.${section}`)}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <StoreSettingsForm store={store} />
      <PaymentSettingsForm payments={payments} />
      <ShamcashSettingsForm shamcash={shamcash} />
      <ExchangeRateForm exchange={exchange} />
    </div>
  );
}
