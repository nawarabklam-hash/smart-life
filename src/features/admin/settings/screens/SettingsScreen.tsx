import { Settings } from "lucide-react";
import { FreshOnVisit } from "@/components/admin/FreshOnVisit";
import { SectionHeader } from "@/components/admin/SectionHeader";
import { Tabs } from "@/components/admin/Tabs";
import { adminT } from "@/features/admin/i18n";
import { ExchangeTab } from "../components/ExchangeTab";
import { PaymentTab } from "../components/PaymentTab";
import { SettingsWorkspace } from "../components/SettingsWorkspace";
import { StoreTab } from "../components/StoreTab";
import { loadForSettings } from "../load";
import { exchangeNeedsLook, parseSettingsTab, settingsHref, settingsTabs, shamcashNeedsLook } from "../schemas";
import { getSettings } from "../services";

/**
 * /admin/settings (SRS §6.12, FX1, the owner's): three tabs, store information, payment and the
 * exchange rate, the open one in the URL (?tab=payment). Each tab saves alone; a tab with something
 * to look at (Sham Cash test data, a rate off the market) gets an amber dot.
 */
export async function SettingsScreen({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const t = adminT("Settings");
  const tab = parseSettingsTab((await searchParams).tab);
  const { store, payments, shamcash, exchange } = await loadForSettings(getSettings);
  const now = new Date();
  const look = { store: false, payment: shamcashNeedsLook(payments, shamcash), exchange: exchangeNeedsLook(exchange, now) };

  return (
    <div data-page="themed" className="animate-page-in mx-auto max-w-5xl space-y-5">
      <SectionHeader icon={Settings} title={t("title")} description={t("intro")} />
      <Tabs
        label={t("title")}
        active={tab}
        items={settingsTabs.map((key) => ({
          key,
          label: t(`tabs.${key}`),
          href: settingsHref(key),
          dot: look[key],
          dotLabel: t("tabs.needsLook"),
        }))}
      />
      <FreshOnVisit>
        <SettingsWorkspace key={tab}>
          {tab === "store" ? <StoreTab store={store} /> : null}
          {tab === "payment" ? <PaymentTab payments={payments} shamcash={shamcash} /> : null}
          {tab === "exchange" ? <ExchangeTab exchange={exchange} now={now.toISOString()} /> : null}
        </SettingsWorkspace>
      </FreshOnVisit>
    </div>
  );
}
