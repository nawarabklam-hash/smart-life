import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { PageScreen } from "@/features/admin/pages/screens/PageScreen";

export const metadata: Metadata = { title: adminT("Pages")("title") };

/** /admin/content/pages/{key}: edit one static page (SRS §6.11). */
export default function AdminPageEditPage({ params }: PageProps<"/admin/content/pages/[key]">) {
  return <PageScreen params={params} />;
}
