import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { OrderScreen } from "@/features/admin/orders/screens/OrderScreen";

export const metadata: Metadata = { title: adminT("Orders")("title") };

/** /admin/orders/{id}: one order (SRS §6.4). */
export default function AdminOrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  return <OrderScreen params={params} />;
}
