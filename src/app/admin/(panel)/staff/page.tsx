import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { StaffScreen } from "@/features/admin/staff/screens/StaffScreen";

export const metadata: Metadata = { title: adminT("Staff")("title") };

/** /admin/staff: the staff accounts (SRS §4.5, §6.12). */
export default function AdminStaffPage({ searchParams }: PageProps<"/admin/staff">) {
  return <StaffScreen searchParams={searchParams} />;
}
