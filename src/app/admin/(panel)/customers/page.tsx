import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { CustomersScreen } from "@/features/admin/customers/screens/CustomersScreen";

export const metadata: Metadata = { title: adminT("Customers")("title") };

/** /admin/customers: customers and traders (SRS §6.7). */
export default function AdminCustomersPage({ searchParams }: PageProps<"/admin/customers">) {
  return <CustomersScreen searchParams={searchParams} />;
}
