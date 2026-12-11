import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { CustomerScreen } from "@/features/admin/customers/screens/CustomerScreen";

export const metadata: Metadata = { title: adminT("Customers")("title") };

/** /admin/customers/{id}: one account, its addresses and its orders (SRS §6.7). */
export default function AdminCustomerPage({ params, searchParams }: PageProps<"/admin/customers/[id]">) {
  return <CustomerScreen params={params} searchParams={searchParams} />;
}
