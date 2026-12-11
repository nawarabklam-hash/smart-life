import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { TraderScreen } from "@/features/admin/traders/screens/TraderScreen";

export const metadata: Metadata = { title: adminT("Traders")("title") };

/** /admin/traders/{id}: one trader, its history and orders (SRS §6.8). */
export default function AdminTraderPage({ params, searchParams }: PageProps<"/admin/traders/[id]">) {
  return <TraderScreen params={params} searchParams={searchParams} />;
}
