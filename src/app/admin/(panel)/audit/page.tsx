import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { AuditScreen } from "@/features/admin/audit/screens/AuditScreen";

export const metadata: Metadata = { title: adminT("Audit")("title") };

/** /admin/audit: the audit log, read only, the owner's (SRS §6.13). */
export default function AdminAuditPage({ searchParams }: PageProps<"/admin/audit">) {
  return <AuditScreen searchParams={searchParams} />;
}
