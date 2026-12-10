import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { OrdersScreen } from "@/features/admin/orders/screens/OrdersScreen";

export const metadata: Metadata = { title: adminT("Orders")("title") };

/** /admin/orders: the orders list (SRS §6.4). */
export default function AdminOrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  return <OrdersScreen searchParams={searchParams} />;
}
