import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { SettingsScreen } from "@/features/admin/settings/screens/SettingsScreen";

export const metadata: Metadata = { title: adminT("Settings")("title") };

/** /admin/settings: store information, payment and the exchange rate, one tab each (SRS §6.12, FX1). */
export default function AdminSettingsPage({ searchParams }: PageProps<"/admin/settings">) {
  return <SettingsScreen searchParams={searchParams} />;
}
