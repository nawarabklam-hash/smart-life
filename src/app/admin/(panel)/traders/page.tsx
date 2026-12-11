import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { TradersScreen } from "@/features/admin/traders/screens/TradersScreen";

export const metadata: Metadata = { title: adminT("Traders")("title") };

/** /admin/traders: traders by status (SRS §6.8). */
export default function AdminTradersPage({ searchParams }: PageProps<"/admin/traders">) {
  return <TradersScreen searchParams={searchParams} />;
}
