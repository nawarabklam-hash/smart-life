import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { NotFoundView } from "@/features/admin/shell/NotFoundView";

export const metadata: Metadata = { title: adminT("AdminError")("notFound.title") };

/** Shown when a panel page calls notFound() (for example an order id that does not exist). */
export default function AdminNotFound() {
  return <NotFoundView />;
}
