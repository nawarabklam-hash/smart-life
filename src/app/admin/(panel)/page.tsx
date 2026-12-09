import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { DashboardScreen } from "@/features/admin/dashboard/screens/DashboardScreen";

export const metadata: Metadata = { title: adminT("Dashboard")("title") };

/** /admin: the admin home (SRS §6.2). */
export default function AdminHomePage({ searchParams }: PageProps<"/admin">) {
  return <DashboardScreen searchParams={searchParams} />;
}
